import {
  ipcMain,
  screen,
  desktopCapturer,
  app,
  globalShortcut,
  BrowserWindow,
} from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* ── ESM __dirname fix ── */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIST_ELECTRON = __dirname;
const DIST = path.join(DIST_ELECTRON, '../dist');

let mainWindow: BrowserWindow | null = null;
let isVisible = true;

/* ════════════════════════════════════════════════
   Window
   ════════════════════════════════════════════════ */

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: 420,
    height: 640,
    x: width - 440,
    y: Math.floor(height / 2 - 320),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    minimizable: true,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: 'Ghost AI',
    webPreferences: {
      preload: path.join(DIST_ELECTRON, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  /* Content protection — invisible to screen capture/sharing */
  mainWindow.setContentProtection(true);
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setMinimumSize(340, 420);

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(DIST, 'index.html'));
  }

  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.on('minimize', () => { isVisible = false; });
  mainWindow.on('restore', () => { isVisible = true; });
  mainWindow.on('show', () => { isVisible = true; });
  mainWindow.on('hide', () => { isVisible = false; });
}

/* ════════════════════════════════════════════════
   Visibility toggle
   ════════════════════════════════════════════════ */

function toggleVisibility() {
  if (!mainWindow) return;
  if (isVisible) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

/* ════════════════════════════════════════════════
   Global shortcuts
   ════════════════════════════════════════════════ */

function registerGlobalShortcuts() {
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    toggleVisibility();
  });

  globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (!mainWindow) return;
    if (!isVisible) { mainWindow.show(); mainWindow.focus(); }
    mainWindow.webContents.send('trigger-screen-capture');
  });

  globalShortcut.register('CommandOrControl+Shift+O', () => {
    if (!mainWindow) return;
    if (!isVisible) { mainWindow.show(); mainWindow.focus(); }
    mainWindow.webContents.send('trigger-ocr-capture');
  });
}

/* ════════════════════════════════════════════════
   IPC Handlers
   ════════════════════════════════════════════════ */

ipcMain.handle('capture-screen', async () => {
  const wasVisible = isVisible;
  if (mainWindow && wasVisible) {
    mainWindow.hide();
  }
  await new Promise(resolve => setTimeout(resolve, 400));

  try {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.size;
    const scaleFactor = primaryDisplay.scaleFactor;

    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: {
        width: Math.floor(width * scaleFactor),
        height: Math.floor(height * scaleFactor),
      },
    });

    const screenshot = sources.length > 0 ? sources[0].thumbnail.toDataURL() : null;

    if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
    return screenshot;
  } catch (err) {
    console.error('Screen capture failed:', err);
    if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
    return null;
  }
});

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('window-close', () => {
  app.quit();
});

ipcMain.on('set-opacity', (_event, opacity: number) => {
  mainWindow?.setOpacity(Math.max(0.1, Math.min(1, opacity)));
});

ipcMain.on('set-clickthrough', (_event, enabled: boolean) => {
  if (mainWindow) {
    mainWindow.setIgnoreMouseEvents(enabled, { forward: true });
  }
});

ipcMain.on('set-always-on-top', (_event, enabled: boolean) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(enabled, enabled ? 'screen-saver' : 'normal');
  }
});

ipcMain.on('set-content-protection', (_event, enabled: boolean) => {
  mainWindow?.setContentProtection(enabled);
});

/* ════════════════════════════════════════════════
   App lifecycle
   ════════════════════════════════════════════════ */

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
  });
}

app.whenReady().then(() => {
  createWindow();
  registerGlobalShortcuts();
  console.log('Ghost AI started.');
  console.log('Window position:', mainWindow?.getBounds());
  console.log('Dev server URL:', process.env.VITE_DEV_SERVER_URL || 'N/A (production)');
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    globalShortcut.unregisterAll();
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
