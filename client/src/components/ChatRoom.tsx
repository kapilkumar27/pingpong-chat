import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Hash,
  Loader2,
  LogOut,
  Search,
  Users,
  X,
} from 'lucide-react';
import { User } from '../../../shared/types';
import { ConnectionStatus } from '../hooks/useWebSocket';
import { highlightMatch } from '../utils/highlight';
import { CopyButton } from './CopyButton';
import { MessageInput } from './MessageInput';

export interface ChatMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: number;
  isSystem?: boolean;
}

interface ChatRoomProps {
  roomId: string;
  inviteUrl: string;
  username: string;
  users: User[];
  messages: ChatMessage[];
  typingUsers: string[];
  connectionStatus: ConnectionStatus;
  error: string | null;
  searchFocusTrigger: number;
  onSendMessage: (content: string) => void;
  onTypingChange: (isTyping: boolean) => void;
  onCopyError: (msg: string) => void;
  onLeaveRoom: () => void;
  onOpenParticipants: () => void;
  onDismissError: () => void;
}

const KEYCAP_CLASS =
  'inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-surface border-2 border-ink-border shadow-[1px_1px_0px_var(--shadow-ink)] font-mono text-[10px] font-bold leading-none text-cream';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTypingBanner(typingUsers: string[]): string {
  if (typingUsers.length === 0) return '';
  if (typingUsers.length === 1) return `${typingUsers[0]} is typing...`;
  if (typingUsers.length === 2) {
    return `${typingUsers[0]} and ${typingUsers[1]} are typing...`;
  }
  return `${typingUsers[0]} and ${typingUsers.length - 1} others are typing...`;
}

export const ChatRoom: React.FC<ChatRoomProps> = ({
  roomId,
  inviteUrl,
  username,
  users,
  messages,
  typingUsers,
  connectionStatus,
  error,
  searchFocusTrigger,
  onSendMessage,
  onTypingChange,
  onCopyError,
  onLeaveRoom,
  onOpenParticipants,
  onDismissError,
}) => {
  const feedRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevMessageCountRef = useRef(messages.length);

  useEffect(() => {
    if (searchFocusTrigger > 0) {
      searchInputRef.current?.focus();
    }
  }, [searchFocusTrigger]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (msg) =>
        msg.content.toLowerCase().includes(q) ||
        msg.sender.toLowerCase().includes(q)
    );
  }, [messages, searchQuery]);

  useEffect(() => {
    const prevCount = prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;
    const added = messages.length - prevCount;

    if (added <= 0) return;

    if (isScrolledUp || searchQuery.trim().length > 0) {
      setUnreadCount((count) => count + added);
    } else {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isScrolledUp, searchQuery]);

  const syncScrollState = (el: HTMLDivElement) => {
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 120;
    setIsScrolledUp(scrolledUp);
    if (!scrolledUp) {
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    if (feedRef.current) {
      syncScrollState(feedRef.current);
    }
  }, [filteredMessages.length]);

  const handleFeedScroll = (e: React.UIEvent<HTMLDivElement>) => {
    syncScrollState(e.currentTarget);
  };

  const jumpToLatest = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setUnreadCount(0);
    setIsScrolledUp(false);
  };

  const typingText = formatTypingBanner(typingUsers);
  const hasSearch = searchQuery.trim().length > 0;
  const hasUserMessages = messages.some((msg) => !msg.isSystem);
  const isReconnecting =
    connectionStatus === 'connecting' || connectionStatus === 'reconnecting';

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex-1 flex flex-col min-h-0 relative focus:outline-none print-expand"
    >
      {/* Print-only Transcript Header */}
      <div className="print-only pb-3 mb-4 border-b border-neutral-300">
        <h1 className="text-xl font-bold text-black">
          PingPong Chat Transcript
        </h1>
        <p className="text-xs font-mono text-neutral-700 mt-1">
          Room: {roomId} · Participants: {users.length} · Printed{' '}
          {new Date().toLocaleString()}
        </p>
      </div>

      {/* Grid-Divided Sticky Room Sub-Header + Message Search */}
      <div className="sticky top-0 z-30 bg-surface border-b-2 border-ink-border px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0 print-hide">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-md bg-gold border-2 border-ink-border shadow-[1px_1px_0px_var(--shadow-ink)] flex items-center justify-center text-gold-ink shrink-0">
            <Hash className="w-4 h-4" />
          </span>
          <span className="block font-mono text-xs font-bold text-cream truncate max-w-[140px] sm:max-w-[260px]">
            {roomId}
          </span>
          <CopyButton
            text={roomId}
            ariaLabel="Copy Room ID"
            variant="compact"
            onCopyError={onCopyError}
          />
        </div>

        {/* Message Search Bar */}
        <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-md sm:border-l-2 sm:border-ink-border sm:pl-3">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search messages or sender"
              aria-label="Search chat messages"
              className="w-full pl-8 pr-20 py-1 rounded-md bg-surface border-2 border-ink-border text-xs font-medium text-cream placeholder:text-muted transition-colors"
            />
            {hasSearch ? (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold text-secondary tabular-nums">
                  {filteredMessages.length}/{messages.length}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear message search"
                  className="p-0.5 rounded text-muted hover:text-cream transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-0.5"
              >
                <kbd className={KEYCAP_CLASS}>Ctrl</kbd>
                <kbd className={KEYCAP_CLASS}>K</kbd>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:hidden shrink-0">
            <button
              type="button"
              onClick={onOpenParticipants}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-cream"
              aria-label="Open participants menu"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{users.length}</span>
            </button>

            <CopyButton
              text={inviteUrl}
              ariaLabel="Copy Invite Link"
              variant="primary"
              className="px-2 py-1"
              copiedLabel=""
              onCopyError={onCopyError}
            />

            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-danger-bg border-2 border-danger-border shadow-brutal-sm text-xs font-bold text-danger-text"
              aria-label="Leave room"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Reconnecting Pulse Banner */}
      {isReconnecting && (
        <div
          role="status"
          aria-live="polite"
          className="mx-3 sm:mx-5 mt-3 flex items-center gap-2 px-3 py-2 rounded-md bg-status-reconnecting border-2 border-status-reconnecting-border shadow-brutal-sm text-xs font-bold text-status-reconnecting-text animate-pulse print-hide"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span className="font-mono text-[11px]">
            {connectionStatus === 'reconnecting'
              ? 'Reconnecting to room and syncing participants...'
              : 'Connecting to room...'}
          </span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="mx-3 sm:mx-5 mt-3 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-danger-bg border-2 border-danger-border shadow-brutal-sm text-danger-text text-xs font-semibold print-hide"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="font-mono text-[10px] font-bold uppercase underline hover:opacity-80 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Auto-scrolling Message Feed */}
      <div
        ref={feedRef}
        onScroll={handleFeedScroll}
        className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-2.5 relative print-transcript-feed"
      >
        {filteredMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
            <p className="text-sm text-secondary">
              No messages match{' '}
              <code className="font-mono font-bold text-cream">
                &ldquo;{searchQuery.trim()}&rdquo;
              </code>
              .
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-3 py-1.5 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border shadow-brutal-sm font-mono text-[11px] font-bold uppercase text-gold-ink transition-all"
            >
              Clear search
            </button>
          </div>
        ) : (
          <>
            {filteredMessages.map((msg) => {
              if (msg.isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center py-0.5">
                    <span className="px-3 py-1 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm font-mono text-[11px] font-bold uppercase tracking-wide text-cream print-message-bubble">
                      {highlightMatch(msg.content, searchQuery)}
                    </span>
                  </div>
                );
              }

              const isOwn =
                msg.sender.toLowerCase() === username.toLowerCase();

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isOwn ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`group max-w-[85%] sm:max-w-[70%] rounded-lg px-3.5 py-2 border-2 border-ink-border shadow-brutal-sm transition-all print-message-bubble ${
                      isOwn
                        ? 'bg-gold text-[#111111] print-message-own'
                        : 'bg-surface text-cream'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-0.5">
                      <span
                        className={`font-mono text-[11px] font-bold uppercase tracking-wide ${
                          isOwn ? 'text-[#111111]' : 'text-cream'
                        }`}
                      >
                        {highlightMatch(
                          isOwn ? `${msg.sender} (You)` : msg.sender,
                          searchQuery
                        )}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <CopyButton
                          text={msg.content}
                          ariaLabel={`Copy message from ${msg.sender}`}
                          variant="ghost"
                          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 print-hide"
                          onCopyError={onCopyError}
                        />
                        <span
                          className={`font-mono text-[10px] font-semibold tabular-nums ${
                            isOwn ? 'text-[#2A2408]' : 'text-muted'
                          }`}
                        >
                          {formatTime(msg.timestamp)}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm whitespace-pre-wrap break-words leading-relaxed font-medium">
                      {highlightMatch(msg.content, searchQuery)}
                    </p>
                  </div>
                </div>
              );
            })}

            {!hasUserMessages && !hasSearch && (
              <div className="flex items-center justify-center py-8 print-hide">
                <div className="max-w-md w-full rounded-xl bg-surface border-2 border-ink-border shadow-brutal p-6 text-center space-y-4">
                  <span className="inline-block px-3 py-1 rounded bg-gold border-2 border-ink-border shadow-brutal-sm font-mono text-[11px] font-bold uppercase tracking-wider text-gold-ink">
                    ROOM READY
                  </span>
                  <h2 className="font-display text-xl uppercase tracking-tight text-cream">
                    ROOM READY TO CHAT
                  </h2>
                  <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                    Share the invite link so peers can join, or send your first
                    message below.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t-2 border-ink-border text-[11px] font-medium text-secondary">
                    <span className="inline-flex items-center gap-1">
                      <kbd className={KEYCAP_CLASS}>Enter</kbd>
                      <span>send</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd className={KEYCAP_CLASS}>Shift</kbd>
                      <kbd className={KEYCAP_CLASS}>Enter</kbd>
                      <span>newline</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd className={KEYCAP_CLASS}>Ctrl</kbd>
                      <kbd className={KEYCAP_CLASS}>K</kbd>
                      <span>search</span>
                    </span>
                  </div>
                  <div className="pt-1">
                    <CopyButton
                      text={inviteUrl}
                      label="Copy Invite Link"
                      ariaLabel="Copy Invite Link"
                      variant="primary"
                      onCopyError={onCopyError}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Floating High-Contrast Jump to Latest Button */}
      {isScrolledUp && (
        <div className="pointer-events-none absolute right-4 bottom-[96px] z-20 print-hide">
          <button
            type="button"
            onClick={jumpToLatest}
            aria-label="Jump to Latest"
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#111111] hover:bg-[#262626] border-2 border-ink-border shadow-brutal text-xs font-bold uppercase text-white active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
          >
            <ArrowDown className="w-3.5 h-3.5 text-gold" />
            <span>Jump to Latest</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-gold text-[#111111] font-mono text-[10px] font-bold leading-none tabular-nums">
                +{unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Typing Indicator Strip */}
      <div className="h-5 px-3 sm:px-5 flex items-center shrink-0 print-hide">
        {typingText && (
          <span className="font-mono text-[11px] font-bold text-cream animate-pulse">
            {typingText}
          </span>
        )}
      </div>

      {/* Message Composer */}
      <MessageInput
        disabled={connectionStatus !== 'connected'}
        onSendMessage={onSendMessage}
        onTypingChange={onTypingChange}
      />
    </main>
  );
};
