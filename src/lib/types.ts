export type Msg = {
  id: string;
  role: 'user' | 'ai';
  text: string;
  ts: number;
};

export type Tab = 'chat' | 'ocr' | 'stt' | 'files' | 'tools' | 'logs' | 'settings';

export type LogEntry = {
  id: number;
  level: 'info' | 'success' | 'error' | 'warn';
  text: string;
  ts: number;
};

export type OCRResult = {
  id: string;
  text: string;
  img: string;
  ts: number;
};

export type ChatSession = {
  id: string;
  title: string;
  messages: Msg[];
  createdAt: number;
  updatedAt: number;
};

export type FileAttachment = {
  id: string;
  name: string;
  type: string;        // MIME type
  size: number;
  dataUrl: string;     // base64 data URL
  analysis?: string;   // AI analysis result
  ts: number;
};
