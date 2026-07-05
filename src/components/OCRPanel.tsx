import { ScanText, Clipboard, MessageSquare, X, Loader2 } from 'lucide-react';
import type { OCRResult } from '../lib/types';

interface OCRPanelProps {
  ocrs: OCRResult[];
  loading: boolean;
  onCapture: () => void;
  onCopy: (text: string) => void;
  onSendToChat: (ocr: OCRResult) => void;
  onDelete: (id: string) => void;
}

export default function OCRPanel({
  ocrs, loading, onCapture, onCopy, onSendToChat, onDelete,
}: OCRPanelProps) {
  return (
    <div className="panel-scroll scroll-area fade-in">
      <button onClick={onCapture} className="ocr-capture-btn">
        <ScanText size={16} /> Capture & Extract Text
      </button>

      {loading && (
        <div className="flex items-center justify-center py-10">
          <Loader2 size={20} className="animate-spin text-cyan-400" />
          <span className="ml-3 text-[13px] text-white/30">Extracting text…</span>
        </div>
      )}

      {!ocrs.length && !loading && (
        <div className="empty-state">
          <ScanText size={40} className="text-white/8 mb-3" />
          <p className="text-[13px] font-medium text-white/30">No OCR results yet</p>
          <p className="text-[11px] text-white/15 mt-1">
            Capture a screen region to extract text
          </p>
        </div>
      )}

      {ocrs.map(o => (
        <div key={o.id} className="ocr-card">
          <div className="ocr-card-header">
            <span className="text-[10px] text-white/25">
              {new Date(o.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <div className="flex items-center gap-1.5">
              <button onClick={() => onCopy(o.text)} className="icon-btn-sm" title="Copy">
                <Clipboard size={12} />
              </button>
              <button onClick={() => onSendToChat(o)} className="icon-btn-sm" title="Send to chat">
                <MessageSquare size={12} />
              </button>
              <button onClick={() => onDelete(o.id)} className="icon-btn-sm icon-btn-danger" title="Delete">
                <X size={12} />
              </button>
            </div>
          </div>
          <img src={o.img} alt="" className="ocr-card-image" />
          <pre className="ocr-card-text scroll-area">{o.text}</pre>
        </div>
      ))}
    </div>
  );
}
