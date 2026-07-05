/**
 * Local Storage Service — Chat history persistence
 * Stores chat sessions as JSON in localStorage for the prototype.
 */
import type { ChatSession, Msg } from './types';

const SESSIONS_KEY = 'ghost-ai-sessions';
const ACTIVE_KEY = 'ghost-ai-active-session';

/** Get all saved chat sessions, newest first. */
export function getSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const sessions: ChatSession[] = JSON.parse(raw);
    return sessions.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

/** Get a single session by ID. */
export function getSession(id: string): ChatSession | null {
  return getSessions().find(s => s.id === id) ?? null;
}

/** Save a session (create or update). */
export function saveSession(session: ChatSession): void {
  const all = getSessions();
  const idx = all.findIndex(s => s.id === session.id);
  if (idx >= 0) {
    all[idx] = session;
  } else {
    all.unshift(session);
  }
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
}

/** Delete a session by ID. */
export function deleteSession(id: string): void {
  const all = getSessions().filter(s => s.id !== id);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
  // If active session was deleted, clear it
  if (getActiveSessionId() === id) {
    clearActiveSessionId();
  }
}

/** Delete all sessions. */
export function clearAllSessions(): void {
  localStorage.removeItem(SESSIONS_KEY);
  clearActiveSessionId();
}

/** Get the active session ID (last used). */
export function getActiveSessionId(): string | null {
  return localStorage.getItem(ACTIVE_KEY);
}

/** Set the active session ID. */
export function setActiveSessionId(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id);
}

/** Clear the active session ID. */
export function clearActiveSessionId(): void {
  localStorage.removeItem(ACTIVE_KEY);
}

/** Create a new session from messages. Title = first user message or fallback. */
export function createSession(messages: Msg[]): ChatSession {
  const firstUser = messages.find(m => m.role === 'user');
  const title = firstUser
    ? firstUser.text.slice(0, 50) + (firstUser.text.length > 50 ? '…' : '')
    : 'New Chat';
  const now = Date.now();
  return {
    id: now.toString(),
    title,
    messages,
    createdAt: now,
    updatedAt: now,
  };
}

/** Auto-save current conversation to the active session. */
export function autoSave(sessionId: string, messages: Msg[]): void {
  const existing = getSession(sessionId);
  if (existing) {
    existing.messages = messages;
    existing.updatedAt = Date.now();
    // Update title if it was "New Chat" and we now have a user message
    if (existing.title === 'New Chat') {
      const firstUser = messages.find(m => m.role === 'user');
      if (firstUser) {
        existing.title = firstUser.text.slice(0, 50) + (firstUser.text.length > 50 ? '…' : '');
      }
    }
    saveSession(existing);
  } else {
    const session = createSession(messages);
    session.id = sessionId;
    saveSession(session);
    setActiveSessionId(sessionId);
  }
}
