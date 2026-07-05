import { Eye, Shield, ShieldOff, Monitor, Mic, Volume2, FileUp, Info } from 'lucide-react';
import { hasApiKey } from '../lib/gemini';

const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;

interface SettingsPanelProps {
  opacity: number;
  setOpacity: (v: number) => void;
  stealth: boolean;
  setStealth: (v: boolean) => void;
  onTop: boolean;
  setOnTop: (v: boolean) => void;
}

export default function SettingsPanel({
  opacity, setOpacity, stealth, setStealth, onTop, setOnTop,
}: SettingsPanelProps) {
  return (
    <div className="panel-scroll scroll-area fade-in">
      <div className="settings-section-title">Display</div>

      {/* Opacity */}
      <div className="settings-card">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <Eye size={15} className="text-cyan-400/60" />
            <span className="settings-label">Opacity</span>
          </div>
          <span className="text-[11px] text-white/30 tabular-nums font-mono">{opacity}%</span>
        </div>
        <input
          type="range"
          min="20"
          max="100"
          value={opacity}
          onChange={e => setOpacity(+e.target.value)}
        />
        {!isElectron && (
          <p className="text-[9px] text-amber-400/40 mt-1.5">⚠ True window opacity requires the Electron build</p>
        )}
      </div>

      {/* Stealth Mode */}
      <div className="settings-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {stealth
              ? <Shield size={15} className="text-emerald-400/80" />
              : <ShieldOff size={15} className="text-white/25" />}
            <div>
              <div className="settings-label">Stealth Mode</div>
              <div className="text-[10px] text-white/20 mt-0.5">
                {stealth ? 'Invisible to screen capture & sharing' : 'Visible to screen capture'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setStealth(!stealth)}
            className={`toggle ${stealth ? 'toggle-on toggle-green' : 'toggle-off'}`}
          >
            <div className="knob" />
          </button>
        </div>
        {!isElectron && (
          <p className="text-[9px] text-amber-400/40 mt-1.5">⚠ Content protection requires the Electron build</p>
        )}
      </div>

      {/* Always on Top */}
      <div className="settings-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Monitor size={15} className={onTop ? 'text-cyan-400/60' : 'text-white/25'} />
            <div>
              <span className="settings-label">Always on Top</span>
              <div className="text-[10px] text-white/20 mt-0.5">
                {onTop ? 'Window stays above all others' : 'Normal window stacking'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setOnTop(!onTop)}
            className={`toggle ${onTop ? 'toggle-on' : 'toggle-off'}`}
          >
            <div className="knob" />
          </button>
        </div>
        {!isElectron && (
          <p className="text-[9px] text-amber-400/40 mt-1.5">⚠ Always-on-top requires the Electron build</p>
        )}
      </div>

      {/* Shortcuts */}
      <div className="settings-section-title mt-5">Shortcuts</div>
      <div className="settings-card space-y-2.5">
        {[
          ['Ctrl+Shift+Space', 'Toggle visibility'],
          ['Ctrl+Shift+H', 'Screen capture'],
          ['Ctrl+Shift+O', 'OCR capture'],
          ['Enter', 'Send message'],
          ['Shift+Enter', 'New line'],
        ].map(([key, desc]) => (
          <div key={key} className="flex items-center justify-between">
            <span className="text-[12px] text-white/40">{desc}</span>
            <kbd className="kbd">{key}</kbd>
          </div>
        ))}
      </div>

      {/* Active Features */}
      <div className="settings-section-title mt-5">Active Features</div>
      <div className="settings-card space-y-3">
        {[
          { icon: Mic, label: 'Voice Input (STT)', color: 'text-violet-400/60', status: 'Active' },
          { icon: Volume2, label: 'Voice Output (TTS)', color: 'text-blue-400/60', status: 'Active' },
          { icon: FileUp, label: 'File Sharing', color: 'text-cyan-400/60', status: 'Active' },
        ].map(f => (
          <div key={f.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <f.icon size={14} className={f.color} />
              <span className="text-[12px] text-white/40">{f.label}</span>
            </div>
            <span className="text-[10px] text-emerald-400/60 font-mono">{f.status}</span>
          </div>
        ))}
      </div>

      {/* About */}
      <div className="settings-section-title mt-5">About</div>
      <div className="settings-card">
        <div className="text-[13px] text-white/70 font-semibold">Ghost AI Overlay</div>
        <div className="text-[11px] text-white/20 mt-0.5">v1.0.0</div>
        <p className="text-[11px] text-white/25 leading-relaxed mt-2">
          An invisible AI assistant that floats above all windows.
          Uses Electron's content protection to remain hidden from
          screen capture & sharing. Powered by Google Gemini.
        </p>
      </div>

      {/* API Status */}
      <div className="settings-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-2.5 h-2.5 rounded-full ${hasApiKey ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <span className="settings-label">API Status</span>
          </div>
          <span className="text-[11px] text-white/25">
            {hasApiKey ? 'Key loaded · gemini-2.5-flash' : 'No key configured'}
          </span>
        </div>
      </div>

      {/* Runtime Environment */}
      <div className="settings-section-title mt-5">Runtime Environment</div>
      <div className="settings-card space-y-2">
        {[
          { label: 'Electron Shell', active: isElectron },
          { label: 'Content Protection', active: isElectron },
          { label: 'Native Screen Capture', active: isElectron },
          { label: 'Window Opacity Control', active: isElectron },
          { label: 'Gemini AI', active: hasApiKey },
        ].map(row => (
          <div key={row.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full ${row.active ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span className="text-[11px] text-white/35">{row.label}</span>
            </div>
            <span className={`text-[10px] font-mono ${row.active ? 'text-emerald-400/50' : 'text-amber-400/50'}`}>
              {row.active ? 'Active' : 'N/A'}
            </span>
          </div>
        ))}
        {!isElectron && (
          <div className="flex items-start gap-2 mt-2 pt-2 border-t border-white/5">
            <Info size={12} className="text-amber-400/50 mt-0.5 shrink-0" />
            <p className="text-[10px] text-amber-400/40 leading-relaxed">
              Running in browser dev mode. Build the app with <code className="text-cyan-400/60">npm run package</code> to get full Electron features.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
