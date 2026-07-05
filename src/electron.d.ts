/**
 * Type declarations for the Electron IPC bridge.
 * These types are available in the renderer process.
 */

export interface IElectronAPI {
  captureScreen: () => Promise<string | null>;
  minimizeWindow: () => void;
  closeWindow: () => void;
  setOpacity: (opacity: number) => void;
  setClickThrough: (enabled: boolean) => void;
  setAlwaysOnTop: (enabled: boolean) => void;
  setContentProtection: (enabled: boolean) => void;
  onTriggerCapture: (callback: () => void) => () => void;
  onTriggerOCR: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: IElectronAPI;
  }
}

export {};
