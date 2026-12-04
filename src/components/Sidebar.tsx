import React, { useState } from 'react';
import { Check, MessageSquare, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Conversation } from '../types/chat';
import { ZentroLogo } from './ZentroLogo';
import { PWAInstallButton } from './PWAStatus';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, newTitle: string) => void;
  onDeleteChat: (id: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const startEditing = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-purple-500/20 bg-[#080610]/95 backdrop-blur-xl transition-transform duration-200 ease-out md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-purple-500/15 px-4">
          <ZentroLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-purple-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-purple-400/35 bg-gradient-to-r from-purple-700/50 to-violet-700/40 px-4 py-2 text-sm font-medium text-white shadow-[0_0_18px_rgba(139,92,246,0.2)] transition hover:border-purple-400/60 hover:from-purple-600/60 hover:to-violet-600/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 active:scale-[0.98] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="mb-2 px-2 text-xs font-medium text-zinc-500">
            Recent Chats
          </p>

          {conversations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-purple-500/15 px-3 py-6 text-center text-xs text-zinc-500">
              Your conversations will appear here.
            </div>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => {
                const isActive = conv.id === activeId;
                const isEditing = editingId === conv.id;
                const isDeleting = confirmDeleteId === conv.id;

                return (
                  <li key={conv.id}>
                    <div
                      onClick={() => {
                        if (!isEditing) {
                          onSelectChat(conv.id);
                          onClose();
                        }
                      }}
                      className={`group flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm transition ${
                        isActive
                          ? 'border border-purple-500/35 bg-purple-600/20 text-white'
                          : 'border border-transparent text-zinc-300 hover:bg-purple-500/10 hover:text-white'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <MessageSquare
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-purple-400' : 'text-zinc-500 group-hover:text-purple-400'
                          }`}
                        />

                        {isEditing ? (
                          <input
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(conv.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            className="w-full rounded-md border border-purple-400/50 bg-[#050508] px-2 py-1 text-sm text-white outline-none"
                          />
                        ) : (
                          <span dir="auto" className="truncate">
                            {conv.title}
                          </span>
                        )}
                      </div>

                      <div
                        className={`flex shrink-0 items-center gap-0.5 ${
                          isEditing || isDeleting || isActive
                            ? 'opacity-100'
                            : 'opacity-100 md:opacity-0 md:group-hover:opacity-100'
                        } transition-opacity`}
                      >
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                commitRename(conv.id);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-emerald-400 hover:bg-emerald-500/15"
                              aria-label="Save conversation name"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(null);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-700/40"
                              aria-label="Cancel rename"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : isDeleting ? (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteChat(conv.id);
                                setConfirmDeleteId(null);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/20"
                              aria-label="Confirm delete"
                              title="Confirm delete"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(null);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-700/40"
                              aria-label="Cancel delete"
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={(e) => startEditing(conv, e)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-purple-500/20 hover:text-purple-200"
                              aria-label="Rename conversation"
                              title="Rename"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(null);
                                setConfirmDeleteId(conv.id);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-red-500/20 hover:text-red-300"
                              aria-label="Delete conversation"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-2 border-t border-purple-500/15 p-4">
          <PWAInstallButton />
          <p className="text-center text-xs text-zinc-500">
            ZENTRO AI · Private Local History
          </p>
        </div>
      </aside>
    </>
  );
};
