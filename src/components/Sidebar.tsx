import { MessageSquare, ScanText, Mic, FileUp, Terminal, Settings, X, Power, Wrench } from 'lucide-react';
import type { Tab } from '../lib/types';

const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;
const eAPI = isElectron ? (window as any).electronAPI : null;

interface SidebarProps {
  open: boolean;
  active: Tab;
  onNavigate: (tab: Tab) => void;
  onClose: () => void;
  ocrCount: number;
  hasErrors: boolean;
}

const navItems: { id: Tab; icon: typeof MessageSquare; label: string; soon?: boolean }[] = [
  { id: 'chat',     icon: MessageSquare, label: 'Chat'     },
  { id: 'ocr',      icon: ScanText,      label: 'OCR'      },
  { id: 'stt',      icon: Mic,           label: 'Voice'    },
  { id: 'files',    icon: FileUp,        label: 'Files'    },
  { id: 'tools',    icon: Wrench,        label: 'Tools'    },
  { id: 'logs',     icon: Terminal,      label: 'Logs'     },
  { id: 'settings', icon: Settings,      label: 'Settings' },
];

export default function Sidebar({ open, active, onNavigate, onClose, ocrCount, hasErrors }: SidebarProps) {
  const handleClose = () => {
    if (eAPI) eAPI.closeWindow();
    else window.close();
  };

  return (
    <>
      {/* Backdrop — blurs content & catches outside clicks */}
      <div
        className={`sidebar-backdrop ${open ? 'sidebar-backdrop-open' : ''}`}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <nav className={`sidebar-drawer ${open ? 'sidebar-drawer-open' : ''}`}>
        {/* Header */}
        <div className="sidebar-header">
          <span className="sidebar-label">Navigation</span>
          <button onClick={onClose} className="sidebar-close-btn" title="Close">
            <X size={14} />
          </button>
        </div>

        {/* Nav items */}
        <div className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => {
                if (!item.soon) {
                  onNavigate(item.id);
                  onClose();
                }
              }}
              className={`sidebar-item ${active === item.id ? 'sidebar-item-active' : ''} ${item.soon ? 'sidebar-item-soon' : ''}`}
              title={item.soon ? `${item.label} — Coming Soon` : item.label}
            >
              <item.icon size={17} />
              <span className="sidebar-item-label">{item.label}</span>

              {/* Badges */}
              {item.soon && <span className="sidebar-soon-badge">Soon</span>}
              {item.id === 'ocr' && ocrCount > 0 && (
                <span className="sidebar-count-badge">{ocrCount}</span>
              )}
              {item.id === 'logs' && hasErrors && (
                <span className="sidebar-err-badge">!</span>
              )}
            </button>
          ))}
        </div>

        {/* Footer — always-visible shutdown */}
        <div className="sidebar-footer">
          <button onClick={handleClose} className="sidebar-quit-btn">
            <Power size={15} />
            <span>Quit App</span>
          </button>
        </div>
      </nav>
    </>
  );
}
