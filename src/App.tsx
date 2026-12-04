/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Menu, Plus } from 'lucide-react';
import type { Conversation, Message } from './types/chat';
import { Sidebar } from './components/Sidebar';
import { ZentroLogo } from './components/ZentroLogo';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { OfflineIndicator } from './components/PWAStatus';

const STORAGE_KEY = 'zentro_ai_conversations_v1';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildTitleFromPrompt(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 38) return clean;
  return `${clean.slice(0, 38)}…`;
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Conversation[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return [];
  });

  const [activeId, setActiveId] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Conversation[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed[0].id;
        }
      }
    } catch {
      // Ignore invalid local storage
    }
    return null;
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 200 || isGenerating) {
      scrollToBottom(isGenerating ? 'auto' : 'smooth');
    }
  }, [activeConversation?.messages, isGenerating, scrollToBottom]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollButton(distanceFromBottom > 220);
  };

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
    setStreamingMessageId(null);
  }, []);

  const streamAssistantReply = useCallback(
    async (
      conversationId: string,
      historyForApi: Array<{ role: 'user' | 'assistant'; content: string }>,
      assistantMessageId: string
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsGenerating(true);
      setStreamingMessageId(assistantMessageId);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: historyForApi }),
          signal: controller.signal,
        });

        if (!res.ok) {
          let errMessage = 'Something went wrong while contacting ZENTRO AI.';
          try {
            const errJson = (await res.json()) as { error?: string };
            if (errJson.error) errMessage = errJson.error;
          } catch {
            // Keep default message
          }
          throw new Error(errMessage);
        }

        if (!res.body) {
          throw new Error('Empty response stream received from server.');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let accumulated = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          accumulated += decoder.decode(value, { stream: true });
          const currentText = accumulated;

          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === conversationId
                ? {
                    ...conv,
                    updatedAt: Date.now(),
                    messages: conv.messages.map((msg) =>
                      msg.id === assistantMessageId
                        ? { ...msg, content: currentText }
                        : msg
                    ),
                  }
                : conv
            )
          );
        }

        const trailing = decoder.decode();
        if (trailing) {
          accumulated += trailing;
          const finalText = accumulated;
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === conversationId
                ? {
                    ...conv,
                    updatedAt: Date.now(),
                    messages: conv.messages.map((msg) =>
                      msg.id === assistantMessageId
                        ? { ...msg, content: finalText }
                        : msg
                    ),
                  }
                : conv
            )
          );
        }

        if (!accumulated.trim()) {
          throw new Error('No response was generated. Please try again.');
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === conversationId
                ? {
                    ...conv,
                    messages: conv.messages.filter(
                      (m) => m.id !== assistantMessageId || m.content.trim().length > 0
                    ),
                  }
                : conv
            )
          );
          return;
        }

        const errText =
          err instanceof Error ? err.message : 'Network error. Please try again.';

        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  messages: conv.messages.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: errText, error: true }
                      : msg
                  ),
                }
              : conv
          )
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsGenerating(false);
        setStreamingMessageId(null);
      }
    },
    []
  );

  const handleSend = useCallback(
    async (text: string) => {
      if (isGenerating) return;

      const userMsg: Message = {
        id: createId(),
        role: 'user',
        content: text,
        createdAt: Date.now(),
      };

      const assistantMsg: Message = {
        id: createId(),
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
      };

      let targetConversationId = activeId;
      let historyForApi: Array<{ role: 'user' | 'assistant'; content: string }> = [];

      if (!targetConversationId || !activeConversation) {
        targetConversationId = createId();
        const newConv: Conversation = {
          id: targetConversationId,
          title: buildTitleFromPrompt(text),
          messages: [userMsg, assistantMsg],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(targetConversationId);
        historyForApi = [{ role: 'user', content: text }];
      } else {
        const cleanExisting = activeConversation.messages
          .filter((m) => !m.error && m.content.trim().length > 0)
          .map((m) => ({ role: m.role, content: m.content }));

        historyForApi = [...cleanExisting, { role: 'user', content: text }];

        const isFirstUserMessage = activeConversation.messages.length === 0;
        const convId = targetConversationId;

        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === convId
              ? {
                  ...conv,
                  title: isFirstUserMessage ? buildTitleFromPrompt(text) : conv.title,
                  updatedAt: Date.now(),
                  messages: [...conv.messages, userMsg, assistantMsg],
                }
              : conv
          )
        );
      }

      await streamAssistantReply(targetConversationId, historyForApi, assistantMsg.id);
    },
    [activeConversation, activeId, isGenerating, streamAssistantReply]
  );

  const handleRegenerate = useCallback(async () => {
    if (isGenerating || !activeConversation) return;

    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.role !== 'assistant') return;

    const precedingMessages = msgs.slice(0, -1);
    const historyForApi = precedingMessages
      .filter((m) => !m.error && m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    if (historyForApi.length === 0) return;

    const freshAssistantMsg: Message = {
      id: createId(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    const convId = activeConversation.id;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === convId
          ? {
              ...conv,
              updatedAt: Date.now(),
              messages: [...precedingMessages, freshAssistantMsg],
            }
          : conv
      )
    );

    await streamAssistantReply(convId, historyForApi, freshAssistantMsg.id);
  }, [activeConversation, isGenerating, streamAssistantReply]);

  const handleNewChat = useCallback(() => {
    if (isGenerating) {
      stopGeneration();
    }
    setActiveId(null);
  }, [isGenerating, stopGeneration]);

  const handleSelectChat = useCallback(
    (id: string) => {
      if (isGenerating) {
        stopGeneration();
      }
      setActiveId(id);
    },
    [isGenerating, stopGeneration]
  );

  const handleRenameChat = useCallback((id: string, newTitle: string) => {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, title: newTitle } : conv))
    );
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      if (id === activeId && isGenerating) {
        stopGeneration();
      }
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (activeId === id) {
          setActiveId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    },
    [activeId, isGenerating, stopGeneration]
  );

  const messages = activeConversation?.messages ?? [];

  let latestAssistantIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'assistant') {
      latestAssistantIdx = i;
      break;
    }
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden zentro-ambient-bg text-zinc-100">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-purple-500/15 bg-[#050508]/80 px-3 backdrop-blur-xl sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-300 transition hover:bg-purple-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 md:hidden"
              aria-label="Open chat history"
            >
              <Menu className="h-5 w-5" />
            </button>
            <ZentroLogo size="sm" />
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-purple-500/30 bg-purple-950/40 px-3.5 py-2 text-xs font-medium text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-900/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-95 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </button>
        </header>

        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="relative flex flex-1 flex-col overflow-y-auto scroll-smooth"
        >
          {messages.length === 0 ? (
            <WelcomeScreen onSelectPrompt={handleSend} />
          ) : (
            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-3 py-6 sm:px-5">
              {messages.map((msg, idx) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isStreaming={isGenerating && msg.id === streamingMessageId}
                  isLatestAssistant={idx === latestAssistantIdx}
                  onRegenerate={handleRegenerate}
                />
              ))}
              <div ref={messagesEndRef} className="h-2 shrink-0" />
            </div>
          )}

          {showScrollButton && messages.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              className="sticky bottom-4 left-1/2 z-20 mx-auto flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-purple-400/40 bg-[#120C22]/90 text-purple-200 shadow-[0_0_20px_rgba(139,92,246,0.35)] backdrop-blur-md transition hover:bg-purple-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              aria-label="Scroll to latest message"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
        </main>

        <OfflineIndicator />

        <ChatInput
          onSend={handleSend}
          onStop={stopGeneration}
          isGenerating={isGenerating}
        />
      </div>
    </div>
  );
}
