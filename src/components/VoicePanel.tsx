import { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Send, Trash2, Square, AlertTriangle, Type } from 'lucide-react';

interface VoicePanelProps {
  onSendToChat: (text: string) => void;
  onLog: (level: 'info' | 'success' | 'error' | 'warn', text: string) => void;
}

// Check if Web Speech API is available (Chromium/Electron always has it)
const SpeechRecognition =
  typeof window !== 'undefined'
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : null;

const speechSynthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;

export default function VoicePanel({ onSendToChat, onLog }: VoicePanelProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [sttError, setSttError] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [ttsText, setTtsText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const recognitionRef = useRef<any>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      speechSynthesis?.cancel();
    };
  }, []);

  const startListening = useCallback(() => {
    if (!SpeechRecognition) {
      onLog('error', 'Speech recognition not supported in this environment');
      setSttError('Speech recognition API not available. Use the manual text input below.');
      setManualMode(true);
      return;
    }

    setSttError(null);
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setSttError(null);
      onLog('info', 'Voice recognition started');
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += t + ' ';
        } else {
          interim += t;
        }
      }
      if (final) {
        setTranscript(prev => (prev + final).trim());
        setInterimText('');
      } else {
        setInterimText(interim);
      }
    };

    recognition.onerror = (event: any) => {
      const errorType = event.error;
      let msg = `Voice error: ${errorType}`;

      if (errorType === 'network') {
        msg = 'Speech recognition network error — this is common in Electron with content protection. Use the manual text input instead.';
        setSttError('Network error: Speech recognition requires internet access which may be blocked by content protection. Use manual text input below.');
        setManualMode(true);
      } else if (errorType === 'not-allowed') {
        msg = 'Microphone access denied. Please allow microphone access in your system settings.';
        setSttError('Microphone permission denied.');
      } else if (errorType === 'no-speech') {
        msg = 'No speech detected — try speaking louder or closer to the mic';
        // Don't set error for no-speech, it's temporary
      } else {
        setSttError(`Error: ${errorType}`);
      }

      onLog('error', msg);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err: any) {
      onLog('error', `Failed to start voice recognition: ${err.message || err}`);
      setSttError('Failed to start. Try the manual text input below.');
      setManualMode(true);
    }
  }, [onLog]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText('');
    onLog('info', 'Voice recognition stopped');
  }, [onLog]);

  const handleSendToChat = () => {
    const text = manualMode ? manualInput.trim() : transcript.trim();
    if (!text) return;
    onSendToChat(text);
    onLog('success', `Sent ${manualMode ? 'manual' : 'voice'} input to chat (${text.length} chars)`);
    setTranscript('');
    setManualInput('');
  };

  const handleClear = () => {
    setTranscript('');
    setInterimText('');
    setManualInput('');
  };

  const handleSpeak = () => {
    if (!speechSynthesis || !ttsText.trim()) return;
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(ttsText.trim());
    utter.rate = 1;
    utter.pitch = 1;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    speechSynthesis.speak(utter);
    onLog('info', 'Speaking text via TTS');
  };

  const handleStopSpeaking = () => {
    speechSynthesis?.cancel();
    setIsSpeaking(false);
  };

  const activeText = manualMode ? manualInput.trim() : transcript.trim();

  return (
    <div className="panel-scroll scroll-area fade-in">
      {/* STT Section */}
      <div className="voice-section-title">Speech to Text</div>

      {/* Error banner */}
      {sttError && (
        <div className="voice-card" style={{ borderColor: 'rgba(251, 191, 36, 0.2)', background: 'rgba(251, 191, 36, 0.05)' }}>
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={14} className="text-amber-400/80 mt-0.5 shrink-0" />
            <p className="text-[11px] text-amber-400/70 leading-relaxed">{sttError}</p>
          </div>
        </div>
      )}

      <div className="voice-card">
        {/* Mode toggle */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setManualMode(false)}
              className={`voice-action-btn ${!manualMode ? 'voice-action-primary' : ''}`}
              style={{ padding: '4px 10px', fontSize: '10px' }}
            >
              <Mic size={11} /> Voice
            </button>
            <button
              onClick={() => setManualMode(true)}
              className={`voice-action-btn ${manualMode ? 'voice-action-primary' : ''}`}
              style={{ padding: '4px 10px', fontSize: '10px' }}
            >
              <Type size={11} /> Type
            </button>
          </div>
        </div>

        {/* Voice mode */}
        {!manualMode && (
          <>
            <div className="flex items-center justify-center gap-4 mb-4">
              <button
                onClick={isListening ? stopListening : startListening}
                className={`voice-mic-btn ${isListening ? 'voice-mic-btn-active' : ''}`}
                title={isListening ? 'Stop listening' : 'Start listening'}
              >
                {isListening ? (
                  <>
                    <div className="voice-pulse" />
                    <MicOff size={22} />
                  </>
                ) : (
                  <Mic size={22} />
                )}
              </button>
            </div>

            <p className="text-center text-[11px] text-white/25 mb-3">
              {isListening ? 'Listening… speak now' : 'Click the mic to start'}
            </p>

            {/* Transcript */}
            {(transcript || interimText) && (
              <div className="voice-transcript">
                {transcript && <span className="text-white/75">{transcript}</span>}
                {interimText && <span className="text-cyan-400/50 italic"> {interimText}</span>}
              </div>
            )}
          </>
        )}

        {/* Manual text mode */}
        {manualMode && (
          <>
            <textarea
              value={manualInput}
              onChange={e => setManualInput(e.target.value)}
              placeholder="Type your message here to send to chat…"
              className="voice-tts-input"
              rows={4}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendToChat();
                }
              }}
            />
            <p className="text-[10px] text-white/20 mt-1">Press Enter to send, Shift+Enter for new line</p>
          </>
        )}

        {/* Actions */}
        {activeText && (
          <div className="flex items-center gap-2 mt-3">
            <button onClick={handleSendToChat} className="voice-action-btn voice-action-primary">
              <Send size={13} /> Send to Chat
            </button>
            <button onClick={handleClear} className="voice-action-btn">
              <Trash2 size={13} /> Clear
            </button>
          </div>
        )}
      </div>

      {/* TTS Section */}
      <div className="voice-section-title mt-4">Text to Speech</div>

      <div className="voice-card">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            {ttsEnabled
              ? <Volume2 size={15} className="text-cyan-400/60" />
              : <VolumeX size={15} className="text-white/25" />
            }
            <span className="text-[12px] text-white/40">Read AI responses aloud</span>
          </div>
          <button
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`toggle ${ttsEnabled ? 'toggle-on' : 'toggle-off'}`}
          >
            <div className="knob" />
          </button>
        </div>

        <textarea
          value={ttsText}
          onChange={e => setTtsText(e.target.value)}
          placeholder="Type or paste text to speak…"
          className="voice-tts-input"
          rows={3}
        />

        <div className="flex gap-2 mt-3">
          {isSpeaking ? (
            <button onClick={handleStopSpeaking} className="voice-action-btn voice-action-danger">
              <Square size={13} /> Stop
            </button>
          ) : (
            <button onClick={handleSpeak} disabled={!ttsText.trim()} className="voice-action-btn voice-action-primary">
              <Volume2 size={13} /> Speak
            </button>
          )}
        </div>
      </div>

      {/* Status */}
      <div className="voice-card mt-2">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className={`w-2 h-2 rounded-full ${SpeechRecognition ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <span className="text-[11px] text-white/25">
              {SpeechRecognition ? 'Speech API available' : 'Speech API not supported — use manual mode'}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className={`w-2 h-2 rounded-full ${speechSynthesis ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <span className="text-[11px] text-white/25">
              {speechSynthesis ? 'Text-to-Speech available' : 'TTS not supported'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
