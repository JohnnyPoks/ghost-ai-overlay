import { Menu, Maximize2, Minimize2, Minus, Power, Shield, Sparkles } from 'lucide-react';

const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;
const eAPI = isElectron ? (window as any).electronAPI : null;

interface TitleBarProps {
  stealth: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onMenuOpen: () => void;
}

export default function TitleBar({ stealth, expanded, onToggleExpand, onMenuOpen }: TitleBarProps) {
  const handleClose = () => {
    if (eAPI) eAPI.closeWindow();
    else window.close();
  };

  const handleHide = () => {
    if (eAPI) eAPI.minimizeWindow();
  };

  return (
    <div className="drag-bar">
      {/* Left — hamburger menu */}
      <button onClick={onMenuOpen} className="no-drag win-btn" title="Navigation">
        <Menu size={16} />
      </button>

      {/* Center — brand */}
      <div className="no-drag flex items-center gap-2.5">
        <div className="relative">
          <Sparkles size={15} className="text-cyan-400" />
          <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>
        <span className="text-[14px] font-semibold text-white/85 tracking-wide">Ghost AI</span>
        {stealth && (
          <span className="stealth-badge">
            <Shield size={9} /> Stealth
          </span>
        )}
      </div>

      {/* Right — window controls */}
      <div className="no-drag flex items-center gap-0.5">
        <button onClick={onToggleExpand} className="win-btn" title={expanded ? 'Restore' : 'Expand'}>
          {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        </button>
        {eAPI && (
          <button onClick={handleHide} className="win-btn" title="Hide (Ctrl+Shift+Space)">
            <Minus size={13} />
          </button>
        )}
        <button onClick={handleClose} className="win-btn win-btn-close" title="Quit App">
          <Power size={14} />
        </button>
      </div>
    </div>
  );
}
