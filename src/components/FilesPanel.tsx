import { useState, useRef } from 'react';
import { FileUp, X, Eye, MessageSquare, Loader2, Image, FileText, File } from 'lucide-react';
import type { FileAttachment } from '../lib/types';
import { analyzeFile } from '../lib/gemini';

interface FilesPanelProps {
  files: FileAttachment[];
  setFiles: React.Dispatch<React.SetStateAction<FileAttachment[]>>;
  loading: boolean;
  setLoading: (v: boolean) => void;
  onSendToChat: (text: string) => void;
  onCopy: (text: string) => void;
  onLog: (level: 'info' | 'success' | 'error' | 'warn', text: string) => void;
  onToast: (msg: string) => void;
}

const ACCEPTED = '.png,.jpg,.jpeg,.gif,.webp,.txt,.md,.json,.csv,.xml,.html,.css,.js,.ts,.py,.java,.c,.cpp';
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

function getFileIcon(type: string) {
  if (type.startsWith('image/')) return Image;
  if (type.startsWith('text/') || type.includes('json') || type.includes('xml')) return FileText;
  return File;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FilesPanel({
  files, setFiles, loading, setLoading, onSendToChat, onCopy, onLog, onToast,
}: FilesPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const processFile = async (file: globalThis.File) => {
    if (file.size > MAX_SIZE) {
      onToast(`File too large (max ${formatSize(MAX_SIZE)})`);
      return;
    }

    return new Promise<void>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const att: FileAttachment = {
          id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          dataUrl,
          ts: Date.now(),
        };
        setFiles(prev => [att, ...prev]);
        onLog('success', `File added: ${file.name} (${formatSize(file.size)})`);
        resolve();
      };
      reader.onerror = () => {
        onLog('error', `Failed to read: ${file.name}`);
        resolve();
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    for (const f of Array.from(fileList)) {
      await processFile(f);
    }
    // Clear the input so same file can be re-selected
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const items = e.dataTransfer.files;
    for (const f of Array.from(items)) {
      await processFile(f);
    }
  };

  const handleAnalyze = async (att: FileAttachment) => {
    setAnalyzingId(att.id);
    setLoading(true);
    onLog('info', `Analyzing: ${att.name}…`);

    try {
      const b64 = att.dataUrl.split(',')[1];
      const result = await analyzeFile(b64, att.type, att.name);
      setFiles(prev => prev.map(f => f.id === att.id ? { ...f, analysis: result } : f));
      onLog('success', `Analysis complete: ${att.name}`);
      onToast('File analyzed!');
    } catch (err: any) {
      onLog('error', `Analysis failed: ${err.message || err}`);
      onToast('Analysis failed');
    } finally {
      setAnalyzingId(null);
      setLoading(false);
    }
  };

  const handleSendToChat = (att: FileAttachment) => {
    const text = att.analysis
      ? `File: **${att.name}**\n\nAnalysis:\n${att.analysis}\n\nCan you help me with this?`
      : `I uploaded a file: **${att.name}** (${att.type}, ${formatSize(att.size)}). Analyze it for me.`;
    onSendToChat(text);
  };

  const handleDelete = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const Icon = FileUp;

  return (
    <div className="panel-scroll scroll-area fade-in">
      {/* Upload area */}
      <div
        className={`file-drop-zone ${dragOver ? 'file-drop-zone-active' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <FileUp size={24} className="text-cyan-400/50 mb-2" />
        <p className="text-[13px] font-medium text-white/50">Drop files here or click to upload</p>
        <p className="text-[10px] text-white/20 mt-1">Images, text files, code · Max 10 MB</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Empty state */}
      {!files.length && (
        <div className="empty-state">
          <File size={40} className="text-white/8 mb-3" />
          <p className="text-[13px] font-medium text-white/30">No files yet</p>
          <p className="text-[11px] text-white/15 mt-1">Upload files for AI analysis</p>
        </div>
      )}

      {/* File list */}
      {files.map(f => {
        const FIcon = getFileIcon(f.type);
        const isAnalyzing = analyzingId === f.id;

        return (
          <div key={f.id} className="file-card">
            <div className="file-card-header">
              <div className="flex items-center gap-2.5 min-w-0">
                <FIcon size={16} className="text-cyan-400/50 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-[12px] text-white/60 font-medium truncate">{f.name}</div>
                  <div className="text-[10px] text-white/20">{formatSize(f.size)}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {!f.analysis && (
                  <button
                    onClick={() => handleAnalyze(f)}
                    disabled={isAnalyzing}
                    className="icon-btn-sm"
                    title="Analyze with AI"
                  >
                    {isAnalyzing ? <Loader2 size={12} className="animate-spin" /> : <Eye size={12} />}
                  </button>
                )}
                <button onClick={() => handleSendToChat(f)} className="icon-btn-sm" title="Send to Chat">
                  <MessageSquare size={12} />
                </button>
                <button onClick={() => handleDelete(f.id)} className="icon-btn-sm icon-btn-danger" title="Delete">
                  <X size={12} />
                </button>
              </div>
            </div>

            {/* Image preview */}
            {f.type.startsWith('image/') && (
              <img src={f.dataUrl} alt={f.name} className="file-card-image" />
            )}

            {/* Analysis result */}
            {f.analysis && (
              <div className="file-card-analysis">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] text-cyan-400/50 font-semibold uppercase tracking-wider">AI Analysis</span>
                  <button onClick={() => onCopy(f.analysis!)} className="text-[10px] text-white/20 hover:text-white/50 transition-colors">
                    Copy
                  </button>
                </div>
                <p className="text-[12px] text-white/50 leading-relaxed whitespace-pre-wrap">{f.analysis}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
