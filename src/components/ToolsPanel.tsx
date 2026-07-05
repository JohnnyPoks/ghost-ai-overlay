import { useState, useCallback } from 'react';
import { Hash, Type, Braces, Binary, StickyNote, Copy, RefreshCw, Clock } from 'lucide-react';

interface ToolsPanelProps {
  onCopy: (text: string) => void;
  onToast: (msg: string) => void;
}

type ToolId = 'wordcount' | 'json' | 'base64' | 'timestamp' | 'notes';

export default function ToolsPanel({ onCopy, onToast }: ToolsPanelProps) {
  const [activeTool, setActiveTool] = useState<ToolId>('wordcount');
  const [toolInput, setToolInput] = useState('');
  const [toolOutput, setToolOutput] = useState('');
  const [notes, setNotes] = useState(() => {
    try { return localStorage.getItem('ghost-ai-notes') || ''; } catch { return ''; }
  });

  const tools: { id: ToolId; icon: typeof Hash; label: string }[] = [
    { id: 'wordcount', icon: Type,   label: 'Word Counter' },
    { id: 'json',      icon: Braces, label: 'JSON Format' },
    { id: 'base64',    icon: Binary, label: 'Base64' },
    { id: 'timestamp', icon: Clock,  label: 'Timestamp' },
    { id: 'notes',     icon: StickyNote, label: 'Scratchpad' },
  ];

  const runTool = useCallback(() => {
    const text = toolInput;
    switch (activeTool) {
      case 'wordcount': {
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const chars = text.length;
        const charsNoSpace = text.replace(/\s/g, '').length;
        const lines = text.split('\n').length;
        const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length;
        setToolOutput(
          `Words: ${words}\nCharacters: ${chars}\nCharacters (no spaces): ${charsNoSpace}\nLines: ${lines}\nSentences: ${sentences}`
        );
        break;
      }
      case 'json': {
        try {
          const parsed = JSON.parse(text);
          setToolOutput(JSON.stringify(parsed, null, 2));
        } catch (e: any) {
          setToolOutput(`Invalid JSON: ${e.message}`);
        }
        break;
      }
      case 'base64': {
        try {
          // Try to decode first (check if input is valid base64)
          const decoded = atob(text.trim());
          // If it decodes successfully, show both
          const encoded = btoa(text);
          setToolOutput(`Decoded:\n${decoded}\n\nEncoded:\n${encoded}`);
        } catch {
          // Input is not base64, just encode
          try {
            const encoded = btoa(text);
            setToolOutput(`Encoded:\n${encoded}`);
          } catch (e: any) {
            setToolOutput(`Error: ${e.message}`);
          }
        }
        break;
      }
      case 'timestamp': {
        const now = new Date();
        const ts = text.trim();
        if (ts) {
          // Try to parse as number (unix timestamp)
          const num = Number(ts);
          if (!isNaN(num)) {
            const d = new Date(num > 1e12 ? num : num * 1000);
            setToolOutput(
              `Unix → Date:\n${d.toISOString()}\n${d.toLocaleString()}\n\nCurrent time:\nUnix (s): ${Math.floor(now.getTime() / 1000)}\nUnix (ms): ${now.getTime()}\nISO: ${now.toISOString()}`
            );
          } else {
            // Try to parse as date string
            const d = new Date(ts);
            if (!isNaN(d.getTime())) {
              setToolOutput(
                `Date → Unix:\nUnix (s): ${Math.floor(d.getTime() / 1000)}\nUnix (ms): ${d.getTime()}\nISO: ${d.toISOString()}\nLocal: ${d.toLocaleString()}`
              );
            } else {
              setToolOutput(`Could not parse: "${ts}"`);
            }
          }
        } else {
          setToolOutput(
            `Current time:\nUnix (s): ${Math.floor(now.getTime() / 1000)}\nUnix (ms): ${now.getTime()}\nISO: ${now.toISOString()}\nLocal: ${now.toLocaleString()}\nUTC: ${now.toUTCString()}`
          );
        }
        break;
      }
      default:
        break;
    }
  }, [activeTool, toolInput]);

  const saveNotes = useCallback((text: string) => {
    setNotes(text);
    try { localStorage.setItem('ghost-ai-notes', text); } catch { /* */ }
  }, []);

  return (
    <div className="panel-scroll scroll-area fade-in">
      <div className="voice-section-title">Quick Tools</div>

      {/* Tool selector */}
      <div className="flex flex-wrap gap-1.5 px-3 mb-3">
        {tools.map(t => (
          <button
            key={t.id}
            onClick={() => { setActiveTool(t.id); setToolOutput(''); }}
            className={`voice-action-btn ${activeTool === t.id ? 'voice-action-primary' : ''}`}
            style={{ padding: '5px 10px', fontSize: '10px' }}
          >
            <t.icon size={11} /> {t.label}
          </button>
        ))}
      </div>

      {/* Notes tool is special */}
      {activeTool === 'notes' ? (
        <div className="voice-card">
          <p className="text-[11px] text-white/30 mb-2">Quick scratchpad — auto-saved locally</p>
          <textarea
            value={notes}
            onChange={e => saveNotes(e.target.value)}
            placeholder="Jot down notes, snippets, reminders…"
            className="voice-tts-input"
            rows={10}
          />
          <div className="flex items-center gap-2 mt-2">
            <button onClick={() => onCopy(notes)} className="voice-action-btn voice-action-primary">
              <Copy size={11} /> Copy
            </button>
            <button onClick={() => saveNotes('')} className="voice-action-btn">
              <RefreshCw size={11} /> Clear
            </button>
            <span className="text-[10px] text-white/15 ml-auto">{notes.length} chars</span>
          </div>
        </div>
      ) : (
        <>
          {/* Input */}
          <div className="voice-card">
            <p className="text-[11px] text-white/30 mb-2">
              {activeTool === 'wordcount' && 'Paste text to count words, characters, lines'}
              {activeTool === 'json' && 'Paste JSON to format/validate'}
              {activeTool === 'base64' && 'Enter text to encode, or base64 to decode'}
              {activeTool === 'timestamp' && 'Enter a unix timestamp or date string (or leave empty for now)'}
            </p>
            <textarea
              value={toolInput}
              onChange={e => setToolInput(e.target.value)}
              placeholder="Paste or type input…"
              className="voice-tts-input"
              rows={5}
            />
            <div className="flex gap-2 mt-2">
              <button onClick={runTool} className="voice-action-btn voice-action-primary">
                <RefreshCw size={11} /> Run
              </button>
              <button onClick={() => { setToolInput(''); setToolOutput(''); }} className="voice-action-btn">
                Clear
              </button>
            </div>
          </div>

          {/* Output */}
          {toolOutput && (
            <div className="voice-card mt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-white/30">Output</span>
                <button onClick={() => onCopy(toolOutput)} className="voice-action-btn" style={{ padding: '3px 8px', fontSize: '10px' }}>
                  <Copy size={10} /> Copy
                </button>
              </div>
              <div className="voice-transcript" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '11px' }}>
                {toolOutput}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
