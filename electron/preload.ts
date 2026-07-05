import { contextBridge, ipcRenderer } from 'electron';

/**
 * Preload script: Exposes a safe, typed API to the renderer process
 * via contextBridge. No Node.js APIs are leaked to the renderer.
 */
const electronAPI = {
  // Screen capture (hides overlay, captures, returns base64)
  captureScreen: (): Promise<string | null> =>
    ipcRenderer.invoke('capture-screen'),

  // Window controls
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),

  // Display settings
  setOpacity: (opacity: number) => ipcRenderer.send('set-opacity', opacity),
  setClickThrough: (enabled: boolean) =>
    ipcRenderer.send('set-clickthrough', enabled),
  setAlwaysOnTop: (enabled: boolean) =>
    ipcRenderer.send('set-always-on-top', enabled),
  setContentProtection: (enabled: boolean) =>
    ipcRenderer.send('set-content-protection', enabled),

  // Event listeners from main process
  onTriggerCapture: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('trigger-screen-capture', handler);
    return () => {
      ipcRenderer.removeListener('trigger-screen-capture', handler);
    };
  },

  onTriggerOCR: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('trigger-ocr-capture', handler);
    return () => {
      ipcRenderer.removeListener('trigger-ocr-capture', handler);
    };
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Export the type for use in renderer
export type ElectronAPI = typeof electronAPI;
