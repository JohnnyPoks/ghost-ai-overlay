import { useRef, useEffect, type KeyboardEvent } from 'react';
import { Send, Copy, Trash2, History, Plus, X, Trash } from 'lucide-react';
import { renderMarkdown } from '../lib/markdown';
import type { Msg, ChatSession } from '../lib/types';

interface ChatPanelProps {
  messages: Msg[];
  input: string;
  setInput: (v: string) => void;
  loading: boolean;
  onSend: () => void;
  onClear: () => void;
  onCopy: (text: string) => void;
  /* History */
  sessions: ChatSession[];
  currentSessionId: string;
  showHistory: boolean;
  onToggleHistory: () => void;
  onNewChat: () => void;
  onLoadSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onClearHistory: () => void;
}

export default function ChatPanel({
  messages, input, setInput, loading, onSend, onClear, onCopy,
  sessions, currentSessionId, showHistory, onToggleHistory,
  onNewChat, onLoadSession, onDeleteSession, onClearHistory,
}: ChatPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Auto-resize textarea
  useEffect(() => {
    if (taRef.current) {
      taRef.current.style.height = 'auto';
      taRef.current.style.height = Math.min(taRef.current.scrollHeight, 120) + 'px';
    }
  }, [input]);

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <>
      {/* Messages */}
      <div className="chat-messages scroll-area">
        {messages.map(m => (
          <div
            key={m.id}
            className={`msg-row ${m.role === 'user' ? 'msg-row-user' : 'msg-row-ai'} fade-in`}
          >
            <div className={`msg-bubble group ${m.role === 'user' ? 'msg-user' : 'msg-ai'}`}>
              <div className="whitespace-pre-wrap">
                {m.role === 'ai' ? renderMarkdown(m.text) : m.text}
              </div>
              {m.text && (
                <button
                  onClick={() => onCopy(m.text)}
                  className="msg-copy-btn"
                  title="Copy"
                >
                  <Copy size={11} />
                </button>
              )}
            </div>
            <span className="msg-time">
              {new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="msg-row msg-row-ai fade-in">
            <div className="msg-bubble msg-ai flex items-center gap-3">
              <div className="typing-dots">
                <span /><span /><span />
              </div>
              <span className="text-[12px] text-white/25">Thinking…</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* History panel overlay */}
      {showHistory && (
        <div className="chat-history-panel fade-in">
          <div className="chat-history-header">
            <span className="chat-history-title">Chat History</span>
            <div className="flex items-center gap-1.5">
              <button onClick={onNewChat} className="chat-history-action" title="New Chat">
                <Plus size={13} /> New
              </button>
              {sessions.length > 0 && (
                <button onClick={onClearHistory} className="chat-history-action chat-history-danger" title="Clear All">
                  <Trash size={13} /> Clear All
                </button>
              )}
              <button onClick={onToggleHistory} className="chat-history-close" title="Close">
                <X size={14} />
              </button>
            </div>
          </div>
          <div className="chat-history-list scroll-area">
            {sessions.length === 0 && (
              <div className="text-[11px] text-white/20 text-center py-6">No saved sessions yet</div>
            )}
            {sessions.map(s => (
              <div
                key={s.id}
                className={`chat-history-item ${s.id === currentSessionId ? 'chat-history-item-active' : ''}`}
              >
                <button
                  className="chat-history-item-body"
                  onClick={() => onLoadSession(s.id)}
                >
                  <div className="chat-history-item-title">{s.title}</div>
                  <div className="chat-history-item-meta">
                    {s.messages.length} messages · {new Date(s.updatedAt).toLocaleDateString()}
                  </div>
                </button>
                <button
                  onClick={() => onDeleteSession(s.id)}
                  className="chat-history-item-delete"
                  title="Delete session"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="chat-input-area">
        <div className="chat-input-box">
          <textarea
            ref={taRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder="Ask anything…"
            rows={1}
          />
          <button
            onClick={onSend}
            disabled={!input.trim() || loading}
            className="send-btn"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="chat-input-footer">
          <button onClick={onToggleHistory} className="history-btn" title="Chat History">
            <History size={11} /> History ({sessions.length})
          </button>
          <div className="flex items-center gap-2">
            <span>Shift+Enter for new line</span>
            <button onClick={onClear} className="clear-btn">
              <Trash2 size={10} /> Clear
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
