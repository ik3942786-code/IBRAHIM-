import React, { useState } from 'react';
import { AlertCircle, Check, Copy, RotateCcw } from 'lucide-react';
import type { Message } from '../types/chat';
import { MarkdownRenderer, copyTextToClipboard } from './MarkdownRenderer';
import { ZentroLogo } from './ZentroLogo';

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
  isLatestAssistant?: boolean;
  onRegenerate?: () => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  isStreaming = false,
  isLatestAssistant = false,
  onRegenerate,
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const showThinkingDots = !isUser && isStreaming && message.content.length === 0;

  const handleCopy = async () => {
    if (!message.content) return;
    const ok = await copyTextToClipboard(message.content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (isUser) {
    return (
      <div className="flex w-full justify-end animate-zentro-in">
        <div
          dir="auto"
          className="max-w-[86%] sm:max-w-[75%] rounded-2xl rounded-tr-sm border border-purple-500/35 bg-gradient-to-br from-purple-700/45 via-purple-800/35 to-[#160B2E] px-4 py-3 text-[15px] leading-relaxed text-white shadow-[0_4px_24px_rgba(124,58,237,0.18)] whitespace-pre-wrap break-words"
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full items-start gap-3 animate-zentro-in">
      <div className="mt-0.5 shrink-0">
        <div className={isStreaming ? 'animate-zentro-glow' : ''}>
          <ZentroLogo size="sm" showText={false} />
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div
          className={`rounded-2xl rounded-tl-sm border px-4 py-3.5 backdrop-blur-md transition-colors ${
            message.error
              ? 'border-red-500/40 bg-red-950/25'
              : 'border-purple-500/20 bg-[#0D0918]/85'
          }`}
        >
          {showThinkingDots ? (
            <div className="flex items-center gap-2 py-1" aria-label="ZENTRO AI is thinking">
              <span className="h-2 w-2 rounded-full bg-purple-400 zentro-dot-1" />
              <span className="h-2 w-2 rounded-full bg-purple-400 zentro-dot-2" />
              <span className="h-2 w-2 rounded-full bg-purple-400 zentro-dot-3" />
              <span className="ml-1.5 text-xs font-medium text-purple-200/80">
                Thinking...
              </span>
            </div>
          ) : message.error ? (
            <div className="flex items-start gap-2.5 text-sm text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{message.content}</span>
            </div>
          ) : (
            <div>
              <MarkdownRenderer content={message.content} />
              {isStreaming && (
                <span className="ml-1 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-purple-400 align-middle" />
              )}
            </div>
          )}
        </div>

        {!isStreaming && message.content.length > 0 && (
          <div className="flex items-center gap-1 pl-0.5">
            {!message.error && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-purple-500/15 hover:text-purple-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-95 whitespace-nowrap"
                title="Copy response"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}

            {isLatestAssistant && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-purple-500/15 hover:text-purple-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-95 whitespace-nowrap"
                title="Regenerate response"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
