import { useState, useRef, useCallback, useEffect } from 'react';

import type { Msg, Tab, LogEntry, OCRResult, FileAttachment } from './lib/types';
import { hasApiKey, chatWithAI, ocrImage, lastUsedModel } from './lib/gemini';
import { autoSave, getSessions, getActiveSessionId, setActiveSessionId, deleteSession, clearAllSessions, getSession } from './lib/storage';

import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import ChatPanel from './components/ChatPanel';
import OCRPanel from './components/OCRPanel';
import LogsPanel from './components/LogsPanel';
import SettingsPanel from './components/SettingsPanel';
import VoicePanel from './components/VoicePanel';
import FilesPanel from './components/FilesPanel';
import ToolsPanel from './components/ToolsPanel';
import CaptureOverlay from './components/CaptureOverlay';

/* ── Electron bridge ── */
const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;
const eAPI = isElectron ? (window as any).electronAPI : null;

const WELCOME: Msg = {
  id: '0',
  role: 'ai',
  text: `Hey! I'm **Ghost AI** — your invisible assistant.\n\nAsk me anything, or use the OCR tools to extract text from your screen.\n\n**Shortcuts:**\n- **Ctrl+Shift+Space** — show / hide\n- **Ctrl+Shift+H** — screen capture\n- **Ctrl+Shift+O** — OCR capture`,
  ts: Date.now(),
};

/* ═════════════════════════════════════════════════
   App — Main orchestrator
   ═════════════════════════════════════════════════ */
export default function App() {
  /* ── Chat session ── */
  const [sessionId, setSessionId] = useState<string>(() => {
    const active = getActiveSessionId();
    return active || Date.now().toString();
  });
  const [messages, setMessages] = useState<Msg[]>(() => {
    const active = getActiveSessionId();
    if (active) {
      const session = getSession(active);
      if (session && session.messages.length > 0) return session.messages;
    }
    return [WELCOME];
  });
  const [showHistory, setShowHistory] = useState(false);

  /* ── Core state ── */
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<Tab>('chat');
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  /* ── Capture ── */
  const [frame, setFrame] = useState<string | null>(null);
  const [capMode, setCapMode] = useState<'attach' | 'ocr'>('ocr');

  /* ── Settings ── */
  const [opacity, setOpacity] = useState(90);
  const [stealth, setStealth] = useState(true);
  const [onTop, setOnTop] = useState(true);

  /* ── OCR ── */
  const [ocrs, setOcrs] = useState<OCRResult[]>([]);

  /* ── Files ── */
  const [files, setFiles] = useState<FileAttachment[]>([]);
  const [fileLoading, setFileLoading] = useState(false);

  /* ── Logs ── */
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: 0, level: 'info', text: 'Ghost AI initialised', ts: Date.now() },
    {
      id: 1,
      level: hasApiKey ? 'success' : 'warn',
      text: hasApiKey ? 'Gemini API key loaded (gemini-2.5-flash + fallback)' : 'No API key — add GEMINI_API_KEY to .env.local & restart',
      ts: Date.now(),
    },
    {
      id: 2,
      level: isElectron ? 'success' : 'warn',
      text: isElectron
        ? 'Electron shell active · content protection ON · IPC bridge connected'
        : 'Browser mode — screen capture, OCR, opacity, stealth & always-on-top require the Electron build (.exe)',
      ts: Date.now(),
    },
  ]);
  const logId = useRef(3);

  const addLog = useCallback((level: LogEntry['level'], text: string) => {
    setLogs(prev => [...prev, { id: logId.current++, level, text, ts: Date.now() }]);
  }, []);

  /* ── Helpers ── */
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  const copyText = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied!');
    } catch {
      showToast('Copy failed');
    }
  }, [showToast]);

  /* ── Auto-save chat on message change ── */
  useEffect(() => {
    if (messages.length > 1 || messages[0]?.id !== '0') {
      autoSave(sessionId, messages);
      setActiveSessionId(sessionId);
    }
  }, [messages, sessionId]);

  /* ── Effects: Electron IPC ── */
  useEffect(() => {
    if (!eAPI) return;
    const u1 = eAPI.onTriggerCapture(() => startCapture('attach'));
    const u2 = eAPI.onTriggerOCR(() => startCapture('ocr'));
    return () => { u1(); u2(); };
  }, []);

  /* ── Effects: Settings → Electron ── */
  useEffect(() => {
    if (eAPI) {
      eAPI.setOpacity(opacity / 100);
      addLog('info', `Opacity set to ${opacity}%`);
    } else {
      // Browser fallback — apply CSS opacity to the app shell
      const shell = document.querySelector('.app-shell') as HTMLElement;
      if (shell) shell.style.opacity = String(opacity / 100);
    }
  }, [opacity]);

  useEffect(() => {
    if (eAPI) {
      eAPI.setContentProtection(stealth);
      addLog('info', `Stealth mode ${stealth ? 'enabled' : 'disabled'}`);
    }
  }, [stealth]);

  useEffect(() => {
    if (eAPI) {
      eAPI.setAlwaysOnTop(onTop);
      addLog('info', `Always on top ${onTop ? 'enabled' : 'disabled'}`);
    }
  }, [onTop]);

  /* ════════════════════════════════════════════════
     Chat History
     ════════════════════════════════════════════════ */

  const handleNewChat = () => {
    const newId = Date.now().toString();
    setSessionId(newId);
    setMessages([WELCOME]);
    setInput('');
    setShowHistory(false);
    addLog('info', 'New chat session started');
  };

  const handleLoadSession = (id: string) => {
    const session = getSession(id);
    if (session) {
      setSessionId(session.id);
      setMessages(session.messages);
      setActiveSessionId(session.id);
      setShowHistory(false);
      addLog('info', `Loaded chat: ${session.title}`);
    }
  };

  const handleDeleteSession = (id: string) => {
    deleteSession(id);
    if (id === sessionId) {
      handleNewChat();
    }
  };

  const handleClearHistory = () => {
    clearAllSessions();
    handleNewChat();
    addLog('info', 'All chat history cleared');
  };

  /* ════════════════════════════════════════════════
     Screen Capture
     ════════════════════════════════════════════════ */

  const startCapture = async (mode: 'attach' | 'ocr') => {
    setCapMode(mode);
    addLog('info', `Starting ${mode === 'ocr' ? 'OCR' : 'screen'} capture… (${eAPI ? 'Electron' : 'Browser'} mode)`);

    if (eAPI) {
      try {
        const shot = await eAPI.captureScreen();
        if (shot) {
          setFrame(shot);
          addLog('success', 'Screenshot taken via Electron');
        } else {
          addLog('error', 'Capture returned null — desktopCapturer may have failed');
        }
      } catch (err) {
        addLog('error', `Electron capture error: ${err}`);
      }
    } else {
      // Browser fallback — getDisplayMedia
      try {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          addLog('error', 'Screen capture not available in this environment. Use the Electron build (npm run package) for full capture support.');
          showToast('Capture requires Electron. Run the built .exe for screen capture & OCR.');
          return;
        }
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const video = document.createElement('video');
        video.srcObject = stream;
        video.autoplay = true;
        video.onloadedmetadata = () => {
          video.play();
          setTimeout(() => {
            const c = document.createElement('canvas');
            c.width = video.videoWidth;
            c.height = video.videoHeight;
            c.getContext('2d')?.drawImage(video, 0, 0);
            setFrame(c.toDataURL('image/png'));
            stream.getTracks().forEach(t => t.stop());
            addLog('success', 'Screenshot captured via browser');
          }, 400);
        };
      } catch (err: any) {
        if (err?.name === 'NotSupportedError' || err?.name === 'NotAllowedError') {
          addLog('error', `Capture not supported in browser dev mode. Build the app (npm run package) for native screen capture.`);
          showToast('Screen capture requires the Electron .exe build');
        } else {
          addLog('error', `Capture failed: ${err?.message || err}`);
        }
      }
    }
  };

  const handleCropConfirm = async (croppedUrl: string) => {
    setFrame(null);
    if (capMode === 'ocr') {
      await doOCR(croppedUrl);
    } else {
      showToast('Region captured');
      addLog('success', 'Region captured');
    }
  };

  const handleCropCancel = () => {
    setFrame(null);
  };

  /* ════════════════════════════════════════════════
     OCR
     ════════════════════════════════════════════════ */

  const doOCR = async (dataUrl: string) => {
    setLoading(true);
    setTab('ocr');
    addLog('info', 'Running OCR via Gemini…');

    try {
      const b64 = dataUrl.split(',')[1];
      const mime = dataUrl.split(';')[0].split(':')[1];
      const text = await ocrImage(b64, mime);

      setOcrs(prev => [{
        id: Date.now().toString(),
        text,
        img: dataUrl,
        ts: Date.now(),
      }, ...prev]);

      try {
        await navigator.clipboard.writeText(text);
        showToast('Text extracted & copied!');
      } catch {
        showToast('Text extracted');
      }
      addLog('success', `OCR complete — ${text.length} chars`);
    } catch (e: any) {
      addLog('error', `OCR failed: ${e.message || e}`);
      showToast(e.message === 'NO_KEY' ? 'Set API key first' : 'OCR failed');
    } finally {
      setLoading(false);
    }
  };

  /* ════════════════════════════════════════════════
     Chat
     ════════════════════════════════════════════════ */

  const handleSend = async (overrideText?: string) => {
    const text = overrideText || input.trim();
    if (!text) return;

    const userMsg: Msg = {
      id: Date.now().toString(),
      role: 'user',
      text,
      ts: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setLoading(true);
    addLog('info', 'Sending message…');

    try {
      // Pass full conversation history for context
      const currentMessages = [...messages, userMsg];
      const reply = await chatWithAI(text, currentMessages);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: reply,
        ts: Date.now(),
      }]);
      addLog('success', `AI replied (${reply.length} chars · ${lastUsedModel})`);
    } catch (e: any) {
      const errText = e.message === 'NO_KEY'
        ? 'Set your **Gemini API key** to use chat.\n\n1. Open `.env.local` in your project root\n2. Add `GEMINI_API_KEY=your_key_here`\n3. Restart the app (`npm run dev`)'
        : `Error: ${e.message || 'Something went wrong.'}`;

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: errText,
        ts: Date.now(),
      }]);
      addLog('error', `Chat error: ${e.message || e}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([{
      id: Date.now().toString(),
      role: 'ai',
      text: 'Chat cleared. How can I help?',
      ts: Date.now(),
    }]);
    addLog('info', 'Chat cleared');
  };

  const handleOCRSendToChat = (ocr: OCRResult) => {
    setInput(`Extracted text:\n\n${ocr.text}\n\nHelp me with this.`);
    setTab('chat');
  };

  const handleVoiceSendToChat = (text: string) => {
    setTab('chat');
    setTimeout(() => handleSend(text), 50);
  };

  const handleFileSendToChat = (text: string) => {
    setInput(text);
    setTab('chat');
  };

  /* ════════════════════════════════════════════════
     Render
     ════════════════════════════════════════════════ */

  return (
    <div className="app-root" style={{ background: 'transparent' }}>
      <div className={`app-shell ${expanded ? 'is-expanded' : ''}`}>
        <Toast message={toast} />

        <TitleBar
          stealth={stealth}
          expanded={expanded}
          onToggleExpand={() => setExpanded(e => !e)}
          onMenuOpen={() => setMenuOpen(true)}
        />

        <Sidebar
          open={menuOpen}
          active={tab}
          onNavigate={t => { setTab(t); setMenuOpen(false); }}
          onClose={() => setMenuOpen(false)}
          ocrCount={ocrs.length}
          hasErrors={logs.some(l => l.level === 'error')}
        />

        {/* ── Chat ── */}
        {tab === 'chat' && (
          <ChatPanel
            messages={messages}
            input={input}
            setInput={setInput}
            loading={loading}
            onSend={() => handleSend()}
            onClear={handleClearChat}
            onCopy={copyText}
            sessions={getSessions()}
            currentSessionId={sessionId}
            showHistory={showHistory}
            onToggleHistory={() => setShowHistory(v => !v)}
            onNewChat={handleNewChat}
            onLoadSession={handleLoadSession}
            onDeleteSession={handleDeleteSession}
            onClearHistory={handleClearHistory}
          />
        )}

        {/* ── OCR ── */}
        {tab === 'ocr' && (
          <OCRPanel
            ocrs={ocrs}
            loading={loading}
            onCapture={() => startCapture('ocr')}
            onCopy={copyText}
            onSendToChat={handleOCRSendToChat}
            onDelete={id => setOcrs(prev => prev.filter(o => o.id !== id))}
          />
        )}

        {/* ── Voice ── */}
        {tab === 'stt' && (
          <VoicePanel
            onSendToChat={handleVoiceSendToChat}
            onLog={addLog}
          />
        )}

        {/* ── Files ── */}
        {tab === 'files' && (
          <FilesPanel
            files={files}
            setFiles={setFiles}
            loading={fileLoading}
            setLoading={setFileLoading}
            onSendToChat={handleFileSendToChat}
            onCopy={copyText}
            onLog={addLog}
            onToast={showToast}
          />
        )}

        {/* ── Tools ── */}
        {tab === 'tools' && (
          <ToolsPanel
            onCopy={copyText}
            onToast={showToast}
          />
        )}

        {/* ── Logs ── */}
        {tab === 'logs' && (
          <LogsPanel
            logs={logs}
            onClear={() => { setLogs([]); addLog('info', 'Logs cleared'); }}
          />
        )}

        {/* ── Settings ── */}
        {tab === 'settings' && (
          <SettingsPanel
            opacity={opacity}
            setOpacity={setOpacity}
            stealth={stealth}
            setStealth={setStealth}
            onTop={onTop}
            setOnTop={setOnTop}
          />
        )}
      </div>

      {/* ── Screen Capture Overlay ── */}
      {frame && (
        <CaptureOverlay
          frame={frame}
          capMode={capMode}
          onConfirm={handleCropConfirm}
          onCancel={handleCropCancel}
        />
      )}
    </div>
  );
}
