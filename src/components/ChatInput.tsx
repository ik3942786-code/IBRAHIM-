import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square } from 'lucide-react';
import type { VoiceLang } from '../types/chat';

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: {
    isFinal: boolean;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isGenerating: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onStop,
  isGenerating,
}) => {
  const [value, setValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<VoiceLang>('en-US');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextBeforeVoiceRef = useRef('');

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const submitMessage = () => {
    const trimmed = value.trim();
    if (!trimmed || isGenerating) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    onSend(trimmed);
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const toggleVoice = () => {
    setVoiceNotice(null);

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice('Voice input works in Chrome, Edge, and Android Chrome.');
      setTimeout(() => setVoiceNotice(null), 3500);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = false;

      baseTextBeforeVoiceRef.current = value.trim() ? `${value.trim()} ` : '';

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript ?? '';
        }
        setValue(`${baseTextBeforeVoiceRef.current}${transcript}`);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceNotice('Microphone permission was denied.');
          setTimeout(() => setVoiceNotice(null), 3500);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setVoiceNotice('Could not start voice input.');
      setTimeout(() => setVoiceNotice(null), 3000);
    }
  };

  const toggleVoiceLang = () => {
    setVoiceLang((prev) => (prev === 'en-US' ? 'ur-PK' : 'en-US'));
  };

  return (
    <div className="border-t border-purple-500/15 bg-[#050508]/90 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-xl sm:px-4">
      <div className="mx-auto max-w-3xl">
        {voiceNotice && (
          <div className="mb-2 rounded-lg border border-purple-500/30 bg-purple-950/60 px-3 py-1.5 text-center text-xs text-purple-200">
            {voiceNotice}
          </div>
        )}

        <div className="relative flex items-end gap-1.5 rounded-2xl border border-purple-500/30 bg-[#0D0917] p-1.5 shadow-[0_0_24px_rgba(88,28,135,0.18)] transition focus-within:border-purple-400/70 focus-within:shadow-[0_0_28px_rgba(168,85,247,0.28)]">
          <button
            type="button"
            onClick={toggleVoiceLang}
            disabled={isListening}
            title="Switch microphone language (English / Urdu)"
            className="mb-0.5 hidden min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-950/50 px-2.5 text-xs font-medium text-purple-200 transition hover:border-purple-400/50 disabled:opacity-50 sm:inline-flex whitespace-nowrap"
          >
            {voiceLang === 'en-US' ? 'EN' : 'اردو'}
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            dir="auto"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? `Listening (${voiceLang === 'en-US' ? 'English' : 'Urdu'})...`
                : 'Message ZENTRO AI...'
            }
            className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-[15px] leading-relaxed text-white placeholder-zinc-500 outline-none"
          />

          <button
            type="button"
            onClick={toggleVoice}
            onContextMenu={(e) => {
              e.preventDefault();
              toggleVoiceLang();
            }}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            title={`Voice input (${voiceLang === 'en-US' ? 'EN' : 'اردو'})`}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-95 ${
              isListening
                ? 'animate-pulse bg-red-500/25 text-red-300 ring-1 ring-red-400/60'
                : 'text-zinc-400 hover:bg-purple-500/15 hover:text-purple-200'
            }`}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              title="Stop generating"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-400/50 bg-purple-600/35 text-white shadow-[0_0_16px_rgba(168,85,247,0.4)] transition hover:bg-purple-600/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-95"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submitMessage}
              disabled={!value.trim()}
              aria-label="Send message"
              title="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-violet-700 text-white shadow-[0_0_16px_rgba(139,92,246,0.4)] transition hover:from-purple-400 hover:to-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-zinc-500">
          <span>ZENTRO AI can make mistakes. Verify important details.</span>
          <button
            type="button"
            onClick={toggleVoiceLang}
            className="text-purple-300/85 underline-offset-2 hover:underline sm:hidden"
          >
            Mic: {voiceLang === 'en-US' ? 'EN' : 'اردو'}
          </button>
        </div>
      </div>
    </div>
  );
};
