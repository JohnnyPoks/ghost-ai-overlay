/**
 * Gemini AI Service
 * Uses gemini-2.5-flash with automatic fallback chain on 429 quota errors.
 * Fallback order: gemini-2.5-flash → gemini-2.0-flash-lite → gemini-2.0-flash
 * Supports full conversation history + auto-summarization.
 */
import { GoogleGenAI } from '@google/genai';
import type { Msg } from './types';

const API_KEY = (process.env as Record<string, string | undefined>).GEMINI_API_KEY;

/** Ordered fallback models — if one hits quota, try the next */
const MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
];

/** Max chars of context before we auto-summarize (roughly 8k tokens) */
const MAX_CONTEXT_CHARS = 24000;

let _client: GoogleGenAI | null = null;

/** Whether a valid API key is configured */
export const hasApiKey = !!API_KEY;

/** The model that was actually used for the last request */
export let lastUsedModel = MODELS[0];

function getClient(): GoogleGenAI {
  if (!_client) {
    if (!API_KEY) throw new Error('NO_KEY');
    _client = new GoogleGenAI({ apiKey: API_KEY });
  }
  return _client;
}

/**
 * Helper: call generateContent with automatic 429 fallback across models.
 * If a model returns 429 (RESOURCE_EXHAUSTED), tries the next model in the list.
 */
async function generateWithFallback(
  params: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0],
): Promise<string> {
  const ai = getClient();
  let lastError: unknown;

  for (const model of MODELS) {
    try {
      const result = await ai.models.generateContent(params(model));
      lastUsedModel = model;
      return result.text ?? 'No response.';
    } catch (err: any) {
      lastError = err;
      const msg = err?.message ?? String(err);
      // Only retry on 429 / quota errors — anything else, throw immediately
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        console.warn(`[Ghost AI] ${model} quota exhausted, trying next model…`);
        continue;
      }
      throw err;
    }
  }

  // All models exhausted
  throw lastError ?? new Error('All models quota exhausted. Please wait a few minutes and try again.');
}

const SYSTEM_PROMPT =
  'You are Ghost AI, a concise and helpful invisible desktop assistant. ' +
  'Give clear, direct answers. Format responses with markdown when appropriate. ' +
  'Keep responses focused and well-structured. ' +
  'You have access to the full conversation history — use it to maintain context.';

/**
 * Build a Gemini-compatible conversation array from our messages.
 * If the total context is too large, auto-summarize older messages.
 */
function buildConversation(messages: Msg[]): { role: string; parts: { text: string }[] }[] {
  // Filter out system/welcome messages (id '0' or empty)
  const chatMsgs = messages.filter(m => m.id !== '0' && m.text.trim());

  if (chatMsgs.length === 0) return [];

  // Calculate total chars
  const totalChars = chatMsgs.reduce((acc, m) => acc + m.text.length, 0);

  // If under limit, send full history
  if (totalChars <= MAX_CONTEXT_CHARS) {
    return chatMsgs.map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));
  }

  // Over limit — keep last N messages that fit, prepend summary of older ones
  let keepChars = 0;
  let keepFrom = chatMsgs.length;
  for (let i = chatMsgs.length - 1; i >= 0; i--) {
    keepChars += chatMsgs[i].text.length;
    if (keepChars > MAX_CONTEXT_CHARS * 0.6) break;
    keepFrom = i;
  }

  const olderMsgs = chatMsgs.slice(0, keepFrom);
  const recentMsgs = chatMsgs.slice(keepFrom);

  // Build a compact summary of older messages
  const summaryLines = olderMsgs.map(m => {
    const role = m.role === 'user' ? 'User' : 'AI';
    const snippet = m.text.length > 150 ? m.text.slice(0, 150) + '…' : m.text;
    return `${role}: ${snippet}`;
  });

  const summaryText =
    `[CONVERSATION SUMMARY — ${olderMsgs.length} older messages condensed]\n` +
    summaryLines.join('\n');

  const result: { role: string; parts: { text: string }[] }[] = [
    { role: 'user', parts: [{ text: summaryText }] },
    { role: 'model', parts: [{ text: 'Understood, I have the conversation context. How can I help?' }] },
  ];

  for (const m of recentMsgs) {
    result.push({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    });
  }

  return result;
}

/**
 * Send a message to Gemini with full conversation context.
 * @param text — the latest user message
 * @param history — all messages in the current session
 */
export async function chatWithAI(text: string, history: Msg[] = []): Promise<string> {
  // Build conversation from history (minus the latest user message which is already in history)
  const convo = buildConversation(history);

  // If we have conversation history, send as multi-turn
  if (convo.length > 0) {
    // Make sure the last message is from user
    const lastMsg = convo[convo.length - 1];
    if (lastMsg.role !== 'user') {
      convo.push({ role: 'user', parts: [{ text }] });
    }

    return generateWithFallback((model) => ({
      model,
      contents: convo,
      config: {
        systemInstruction: SYSTEM_PROMPT,
      },
    }));
  }

  // Single message — no history
  return generateWithFallback((model) => ({
    model,
    contents: text,
    config: {
      systemInstruction: SYSTEM_PROMPT,
    },
  }));
}

/**
 * Extract text from an image using Gemini Vision (OCR).
 */
export async function ocrImage(base64Data: string, mimeType: string): Promise<string> {
  return generateWithFallback((model) => ({
    model,
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { data: base64Data, mimeType } },
        { text: 'Extract ALL text from this image. Return ONLY the extracted text, preserving the original formatting and layout. No commentary or explanation.' },
      ],
    }],
  }));
}

/**
 * Analyze a file (image, document) using Gemini multimodal.
 * For images: sends as inlineData.
 * For text: sends the content as text.
 */
export async function analyzeFile(
  base64Data: string,
  mimeType: string,
  fileName: string,
  userPrompt?: string,
): Promise<string> {
  const prompt = userPrompt || `Analyze this file "${fileName}" and provide a detailed summary of its contents. Be helpful and thorough.`;

  const isImage = mimeType.startsWith('image/');

  if (isImage) {
    return generateWithFallback((model) => ({
      model,
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: prompt },
        ],
      }],
      config: {
        systemInstruction:
          'You are Ghost AI, a helpful invisible desktop assistant. Analyze files thoroughly and give clear, structured responses with markdown formatting.',
      },
    }));
  }

  // For non-image files, decode base64 to text
  const textContent = atob(base64Data);
  return generateWithFallback((model) => ({
    model,
    contents: `File: "${fileName}" (${mimeType})\n\nContent:\n\`\`\`\n${textContent}\n\`\`\`\n\n${prompt}`,
    config: {
      systemInstruction:
        'You are Ghost AI, a helpful invisible desktop assistant. Analyze files thoroughly and give clear, structured responses with markdown formatting.',
    },
  }));
}
