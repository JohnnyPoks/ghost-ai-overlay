import { useRef, useEffect, useCallback } from 'react';
import { Trash2, ClipboardCopy } from 'lucide-react';
import type { LogEntry } from '../lib/types';

interface LogsPanelProps {
  logs: LogEntry[];
  onClear: () => void;
}

const levelColors: Record<LogEntry['level'], string> = {
  info: 'text-white/40',
  success: 'text-emerald-400/80',
  error: 'text-rose-400/80',
  warn: 'text-amber-400/80',
};

const dotColors: Record<LogEntry['level'], string> = {
  info: 'bg-white/20',
  success: 'bg-emerald-400',
  error: 'bg-rose-400',
  warn: 'bg-amber-400',
};

export default function LogsPanel({ logs, onClear }: LogsPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleCopyLogs = useCallback(async () => {
    const text = logs.map(l => {
      const time = new Date(l.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return `[${time}] [${l.level.toUpperCase()}] ${l.text}`;
    }).join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch { /* ignore */ }
  }, [logs]);

  return (
    <div className="flex-1 flex flex-col fade-in">
      <div className="logs-header">
        <span>Real-time Logs</span>
        <div className="flex items-center gap-1.5">
          <button onClick={handleCopyLogs} className="clear-btn" title="Copy all logs">
            <ClipboardCopy size={10} /> Copy
          </button>
          <button onClick={onClear} className="clear-btn">
            <Trash2 size={10} /> Clear
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-area px-4 py-3">
        {logs.map(l => (
          <div key={l.id} className="log-row">
            <span className="log-time">
              {new Date(l.ts).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
            <span className={`log-dot ${dotColors[l.level]}`} />
            <span className={levelColors[l.level]}>{l.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}
