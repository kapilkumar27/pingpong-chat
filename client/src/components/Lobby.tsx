import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  HelpCircle,
  KeyRound,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  MAX_MESSAGE_LENGTH,
  MAX_USERNAME_LENGTH,
  RATE_LIMIT_MAX_MESSAGES,
  RATE_LIMIT_WINDOW_MS,
} from '../../../shared/types';
import { ConnectionStatus } from '../hooks/useWebSocket';
import { highlightMatch } from '../utils/highlight';

interface LobbyProps {
  username: string;
  roomIdInput: string;
  recentRooms: string[];
  connectionStatus: ConnectionStatus;
  pendingAction: 'creating' | 'joining' | null;
  error: string | null;
  focusTrigger: number;
  siteSearchQuery: string;
  cookieBannerVisible: boolean;
  onUsernameChange: (value: string) => void;
  onRoomIdInputChange: (value: string) => void;
  onSiteSearchChange: (value: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (targetRoomId?: string) => void;
  onReconnect: () => void;
  onDismissError: () => void;
}

export function extractRoomId(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://') || trimmed.includes('?room=')) {
      const url = new URL(
        trimmed.startsWith('http') ? trimmed : `http://localhost/${trimmed}`
      );
      const param = url.searchParams.get('room');
      if (param) return param.trim();
    }
  } catch {
    // Fallback to raw trimmed string
  }
  return trimmed;
}

const ARCHITECTURE_CARDS = [
  {
    term: 'Transport',
    detail:
      'Raw ws server attached to Node http.Server with a GET /health endpoint.',
    tile: 'bg-[#60A5FA] text-[#111111]',
    Icon: Zap,
  },
  {
    term: 'Heartbeat (30s)',
    detail:
      'Server sends RFC 6455 ping frames every 30 seconds and terminates sockets that miss a pong.',
    tile: 'bg-[#4ADE80] text-[#111111]',
    Icon: Activity,
  },
  {
    term: `Rate limit (${RATE_LIMIT_MAX_MESSAGES} / ${RATE_LIMIT_WINDOW_MS / 1000}s)`,
    detail:
      'Per-socket token bucket allows 3 messages per 2 seconds; 2 warnings, then closes with code 1008.',
    tile: 'bg-[#F6D345] text-[#111111]',
    Icon: ShieldCheck,
  },
  {
    term: 'Room lifecycle',
    detail: `crypto.randomUUID() room IDs stored in Map<string, Set<ExtendedWebSocket>>, deleted when empty. Max ${MAX_MESSAGE_LENGTH.toLocaleString()} characters per message.`,
    tile: 'bg-[#C084FC] text-[#111111]',
    Icon: KeyRound,
  },
];

const FAQ_ITEMS = [
  {
    question: 'How do ?room= invite links work?',
    answer:
      'Creating a room generates a crypto.randomUUID() identifier. Copy Invite Link writes ?room=<roomId> to the URL so opening or pasting it pre-fills the Room ID field.',
  },
  {
    question: 'How are disconnected clients removed from rooms?',
    answer:
      'Closing a tab triggers a WebSocket close frame and removes the user immediately. Silent network drops are evicted on the next 30-second ping/pong heartbeat check.',
  },
  {
    question: 'How does the rate limiter handle message bursts?',
    answer:
      'Each socket tracks a token bucket of 3 messages per 2 seconds. Strikes 1 and 2 drop the frame with an ERROR warning; strike 3 (or >10 frames in 2 seconds) closes the socket with code 1008.',
  },
  {
    question: 'Are rooms or messages persisted anywhere?',
    answer:
      'No. Rooms and active connections stay in server memory only and are deleted as soon as the last participant leaves or disconnects.',
  },
  {
    question: 'What does PingPong store in localStorage?',
    answer:
      'Only your light/dark theme choice, recent room IDs, and storage notice preference—no analytics, tracking cookies, or message logs.',
  },
];

export const Lobby: React.FC<LobbyProps> = ({
  username,
  roomIdInput,
  recentRooms,
  connectionStatus,
  pendingAction,
  error,
  focusTrigger,
  siteSearchQuery,
  cookieBannerVisible,
  onUsernameChange,
  onRoomIdInputChange,
  onSiteSearchChange,
  onCreateRoom,
  onJoinRoom,
  onReconnect,
  onDismissError,
}) => {
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const isConnected = connectionStatus === 'connected';
  const isConnectingOrReconnecting =
    connectionStatus === 'connecting' || connectionStatus === 'reconnecting';
  const isBusy = pendingAction !== null;
  const normalizedQuery = siteSearchQuery.trim().toLowerCase();

  useEffect(() => {
    if (focusTrigger > 0) {
      usernameInputRef.current?.focus();
    }
  }, [focusTrigger]);

  useEffect(() => {
    const handleWindowScroll = () => {
      setShowBackToTop(window.scrollY > 200);
    };
    handleWindowScroll();
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleWindowScroll);
  }, []);

  const filteredSpecs = useMemo(() => {
    if (!normalizedQuery) return ARCHITECTURE_CARDS;
    return ARCHITECTURE_CARDS.filter(
      (item) =>
        item.term.toLowerCase().includes(normalizedQuery) ||
        item.detail.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredFaqItems = useMemo(() => {
    if (!normalizedQuery) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.question.toLowerCase().includes(normalizedQuery) ||
        item.answer.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const totalMatches = filteredSpecs.length + filteredFaqItems.length;

  const handleRoomInput = (val: string) => {
    onRoomIdInputChange(extractRoomId(val));
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToFaq = () => {
    document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 lg:py-10 space-y-12 pb-24">
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-danger-bg border-2 border-danger-border shadow-brutal-sm text-danger-text text-xs sm:text-sm font-medium"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {connectionStatus === 'disconnected' && (
                <button
                  type="button"
                  onClick={onReconnect}
                  className="px-2.5 py-1 rounded bg-surface border-2 border-ink-border font-mono text-[11px] font-bold uppercase text-cream hover:bg-gold hover:text-gold-ink transition-colors"
                >
                  Reconnect
                </button>
              )}
              <button
                type="button"
                onClick={onDismissError}
                className="font-mono text-[11px] font-bold uppercase underline hover:opacity-80 transition-opacity"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {normalizedQuery && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-surface border-2 border-ink-border shadow-brutal-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-secondary">
              <Search className="w-3.5 h-3.5 text-cream shrink-0" />
              <span>
                <strong className="font-mono text-cream">{totalMatches}</strong>{' '}
                {totalMatches === 1 ? 'match' : 'matches'} for{' '}
                <code className="font-mono font-bold text-cream">
                  &ldquo;{siteSearchQuery.trim()}&rdquo;
                </code>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSiteSearchChange('')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border-2 border-ink-border bg-gold font-mono text-[11px] font-bold uppercase text-gold-ink hover:bg-gold-hover transition-colors"
            >
              <X className="w-3 h-3" />
              <span>Clear search</span>
            </button>
          </div>
        )}

        {/* Structured 2-Column Hero Grid */}
        <div
          id="arena"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-20"
        >
          {/* Left Hero Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Eyebrow Brand Pill Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-secondary">
                <span className="w-2.5 h-2.5 rounded-full bg-status-connected border border-ink-border" />
                PINGPONG : MULTI ROOM WEBSOCKET CHAT
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-gold border-2 border-ink-border shadow-brutal-sm font-mono text-[10px] font-bold uppercase tracking-wider text-gold-ink">
                RAW WS · IN-MEMORY
              </span>
            </div>

            {/* Bold Uppercase Display Headline */}
            <div className="space-y-3">
              <h1 className="font-display text-4xl sm:text-5xl xl:text-[54px] leading-[0.96] tracking-tight uppercase text-cream">
                PINGPONG.
                <br />
                MULTI-ROOM{' '}
                <span className="inline-block bg-gold text-gold-ink px-2.5 py-0.5 -rotate-1 border-2 border-ink-border shadow-brutal-sm">
                  WEBSOCKET CHAT.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-secondary max-w-xl leading-relaxed">
                Open a temporary room over raw{' '}
                <code className="font-mono text-xs font-bold text-cream">ws</code>{' '}
                or join one with a{' '}
                <code className="font-mono text-xs font-bold text-cream">
                  ?room=
                </code>{' '}
                link. State stays in server memory and clears when the last
                client disconnects.
              </p>
            </div>

            {/* Quick Action Pills */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={!isConnected || isBusy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gold hover:bg-gold-hover disabled:opacity-50 border-2 border-ink-border shadow-brutal-sm text-xs font-bold uppercase tracking-wide text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create room</span>
              </button>

              <button
                type="button"
                onClick={scrollToFaq}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface hover:bg-recessed border-2 border-ink-border shadow-brutal-sm text-xs font-bold uppercase tracking-wide text-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Read FAQ</span>
              </button>
            </div>

            {/* Diagonal-Striped Yellow Hard-Bordered Hero Room Card */}
            <section
              aria-label="Create or join a chat room"
              className="rounded-xl bg-gold bg-brutal-stripes border-2 border-ink-border shadow-brutal p-5 sm:p-6 text-[#111111] space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-lg bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] -rotate-2 flex items-center justify-center text-[#111111] shrink-0">
                    <Plus className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl uppercase tracking-tight text-[#111111]">
                      START OR JOIN A ROOM
                    </h2>
                    <p className="text-xs sm:text-sm text-[#2A2408] font-semibold">
                      Pick a username, create a UUID room, or paste an invite
                      link.
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-block px-2.5 py-1 rounded bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] font-mono text-[10px] font-bold uppercase tracking-wider text-[#111111] shrink-0">
                  UNIVERSAL ROOMS
                </span>
              </div>

              {isConnectingOrReconnecting && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 rounded-md bg-white border-2 border-[#111111] px-3.5 py-2 font-mono text-xs font-semibold text-[#111111]"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>
                    {connectionStatus === 'reconnecting'
                      ? 'Connection dropped. Reconnecting…'
                      : 'Connecting to WebSocket server…'}
                  </span>
                </div>
              )}

              {/* Username Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="lobby-username"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
                >
                  Username (1–{MAX_USERNAME_LENGTH} characters)
                </label>
                <input
                  id="lobby-username"
                  ref={usernameInputRef}
                  type="text"
                  maxLength={MAX_USERNAME_LENGTH}
                  value={username}
                  onChange={(e) => onUsernameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isBusy) {
                      if (roomIdInput.trim()) {
                        onJoinRoom();
                      } else {
                        onCreateRoom();
                      }
                    }
                  }}
                  placeholder="alex"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border-2 border-[#111111] text-sm font-medium text-[#111111] placeholder:text-[#6B665A] transition-colors"
                />
              </div>

              {/* Room ID / Actions */}
              <div className="space-y-1.5">
                <label
                  htmlFor="lobby-room-id"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
                >
                  Room ID or invite link (to join an existing room)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <button
                    type="button"
                    onClick={onCreateRoom}
                    disabled={!isConnected || isBusy}
                    className="sm:col-span-5 inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-md bg-[#111111] hover:bg-[#262626] disabled:opacity-50 disabled:cursor-not-allowed border-2 border-[#111111] shadow-[3px_3px_0px_#FFFFFF] text-sm font-bold text-white active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    <span className="inline-flex items-center gap-2">
                      {pendingAction === 'creating' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Create room</span>
                        </>
                      )}
                    </span>
                    <kbd className="hidden xl:inline-block px-1.5 py-0.5 rounded bg-[#262626] border border-white/30 font-mono text-[9px] font-bold text-white">
                      Enter
                    </kbd>
                  </button>

                  <div className="sm:col-span-7 flex gap-2">
                    <div className="relative flex-1 min-w-0">
                      <input
                        id="lobby-room-id"
                        type="text"
                        value={roomIdInput}
                        onChange={(e) => handleRoomInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (
                            e.key === 'Enter' &&
                            roomIdInput.trim() &&
                            !isBusy
                          ) {
                            onJoinRoom();
                          }
                        }}
                        placeholder="UUID or ?room=<id>"
                        className="w-full pl-3 pr-16 py-2.5 rounded-md bg-white border-2 border-[#111111] font-mono text-xs font-medium text-[#111111] placeholder:text-[#6B665A] transition-colors"
                      />
                      {!roomIdInput && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none hidden sm:inline-flex items-center gap-0.5 absolute right-2 top-1/2 -translate-y-1/2"
                        >
                          <kbd className="px-1 py-0.5 rounded bg-[#F4F0E8] border border-[#111111] font-mono text-[9px] font-bold leading-none text-[#111111]">
                            Ctrl
                          </kbd>
                          <kbd className="px-1 py-0.5 rounded bg-[#F4F0E8] border border-[#111111] font-mono text-[9px] font-bold leading-none text-[#111111]">
                            V
                          </kbd>
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinRoom()}
                      disabled={!isConnected || !roomIdInput.trim() || isBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-white hover:bg-[#F4F0E8] disabled:opacity-50 disabled:cursor-not-allowed border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-xs font-bold text-[#111111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all shrink-0"
                    >
                      {pendingAction === 'joining' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Joining...</span>
                        </>
                      ) : (
                        <>
                          <span>Join room</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Crisp White Protocol Chips Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t-2 border-[#111111]/20">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'WS',
                    'UUID',
                    '30S PING',
                    `${RATE_LIMIT_MAX_MESSAGES}/${RATE_LIMIT_WINDOW_MS / 1000}S LIMIT`,
                    `${MAX_MESSAGE_LENGTH} CHARS`,
                    'CODE 1008',
                  ].map((chip) => (
                    <span
                      key={chip}
                      className="px-2 py-0.5 rounded bg-white border-2 border-[#111111] font-mono text-[10px] font-bold text-[#111111]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#111111]">
                  <span className="w-2 h-2 rounded-full bg-[#4ADE80] border border-[#111111]" />
                  ZERO DATABASE PERSISTENCE
                </span>
              </div>
            </section>

            {/* Grid-Divided Bottom 3-Stat Strip */}
            <div className="grid grid-cols-3 border-2 border-ink-border divide-x-2 divide-ink-border bg-surface rounded-lg shadow-brutal-sm tabular-nums overflow-hidden">
              <div className="px-4 py-3">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                  Heartbeat
                </span>
                <span className="font-display text-2xl sm:text-3xl text-cream">
                  30s
                </span>
              </div>
              <div className="px-4 py-3">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                  Rate Limit
                </span>
                <span className="font-display text-2xl sm:text-3xl text-cream">
                  {RATE_LIMIT_MAX_MESSAGES}/{RATE_LIMIT_WINDOW_MS / 1000}s
                </span>
              </div>
              <div className="px-4 py-3">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                  Max Chars
                </span>
                <span className="font-display text-2xl sm:text-3xl text-cream">
                  {MAX_MESSAGE_LENGTH.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Hard-Bordered Architecture Cards + Recent Rooms Slots */}
          <div className="lg:col-span-5 space-y-6">
            <section
              id="architecture"
              aria-label="Architecture"
              className="space-y-3 scroll-mt-20"
            >
              <h2 className="font-display text-sm uppercase tracking-wider text-cream">
                ARCHITECTURE
              </h2>

              {filteredSpecs.length === 0 ? (
                <div className="p-4 rounded-lg bg-surface border-2 border-dashed border-ink-border text-xs font-medium text-muted">
                  No architecture notes match &ldquo;{siteSearchQuery.trim()}
                  &rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredSpecs.map(({ term, detail, tile, Icon }) => (
                    <div
                      key={term}
                      className="p-3.5 rounded-lg bg-surface border-2 border-ink-border shadow-[3px_3px_0px_var(--shadow-ink)] hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-md border-2 border-ink-border flex items-center justify-center shrink-0 ${tile}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <h3 className="text-xs font-extrabold uppercase tracking-tight text-cream truncate">
                            {highlightMatch(term, siteSearchQuery)}
                          </h3>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-cream shrink-0" />
                      </div>
                      <p className="text-[11px] text-secondary leading-relaxed">
                        {highlightMatch(detail, siteSearchQuery)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Rooms Dashed Slots + Yellow Invite Feature Card */}
            <section
              id="recent"
              aria-label="Recent rooms"
              className="space-y-3 scroll-mt-20"
            >
              <h2 className="font-display text-sm uppercase tracking-wider text-cream">
                RECENT ROOMS
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2.5">
                  {[0, 1, 2].map((slotIdx) => {
                    const recentId = recentRooms[slotIdx];
                    if (recentId) {
                      return (
                        <button
                          key={recentId}
                          type="button"
                          onClick={() => {
                            onRoomIdInputChange(recentId);
                            if (username.trim()) {
                              onJoinRoom(recentId);
                            }
                          }}
                          className="w-full flex items-center justify-between gap-2 p-3 rounded-lg bg-surface border-2 border-ink-border hover:bg-gold hover:text-gold-ink shadow-brutal-sm text-left active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all group"
                        >
                          <div className="min-w-0">
                            <span className="block text-xs font-bold uppercase truncate">
                              Room {recentId.slice(0, 8)}
                            </span>
                            <span className="block font-mono text-[10px] opacity-75 truncate">
                              {recentId}
                            </span>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      );
                    }

                    return (
                      <div
                        key={`empty-${slotIdx}`}
                        className="flex items-center justify-between gap-2.5 p-3 rounded-lg bg-surface border-2 border-dashed border-ink-border text-muted"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded border-2 border-dashed border-ink-border flex items-center justify-center text-xs font-bold shrink-0">
                            +
                          </span>
                          <div className="text-[11px] leading-tight">
                            <span className="block font-bold text-cream">
                              Empty room slot
                            </span>
                            <span>Create or join a room</span>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    );
                  })}
                </div>

                {/* Yellow Share Links Feature Card */}
                <div className="rounded-lg bg-gold border-2 border-ink-border shadow-brutal p-4 flex flex-col justify-between text-[#111111]">
                  <div className="space-y-2">
                    <span className="inline-block px-2 py-0.5 rounded bg-white border-2 border-[#111111] font-mono text-[10px] font-bold uppercase tracking-wider text-[#111111]">
                      ?ROOM= INVITES
                    </span>
                    <h3 className="font-display text-xl uppercase leading-tight text-[#111111]">
                      SHARE ROOM LINKS
                    </h3>
                    <p className="text-xs text-[#2A2408] font-medium leading-relaxed">
                      Every room gets a cryptographic UUID. Copy the link from
                      the header so teammates join in one click.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCreateRoom}
                    disabled={!isConnected || isBusy}
                    className="mt-4 inline-flex items-center justify-between px-3 py-2 rounded-md bg-[#111111] hover:bg-[#262626] disabled:opacity-50 border-2 border-[#111111] shadow-[2px_2px_0px_#FFFFFF] text-xs font-bold text-white active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    <span>
                      {pendingAction === 'creating'
                        ? 'Creating room...'
                        : 'Create room'}
                    </span>
                    {pendingAction === 'creating' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Structured Grid FAQ Disclosure Section */}
        <section
          id="faq"
          aria-label="FAQ"
          className="pt-8 border-t-2 border-ink-border space-y-4 scroll-mt-20"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl uppercase tracking-tight text-cream">
              FREQUENTLY ASKED QUESTIONS
            </h2>
            <span className="px-2.5 py-0.5 rounded bg-gold border-2 border-ink-border shadow-brutal-sm font-mono text-[10px] font-bold uppercase tracking-widest text-gold-ink">
              {filteredFaqItems.length} of {FAQ_ITEMS.length}
            </span>
          </div>

          {filteredFaqItems.length === 0 ? (
            <div className="p-5 rounded-lg bg-surface border-2 border-dashed border-ink-border flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-secondary">
                No FAQ entries match &ldquo;{siteSearchQuery.trim()}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => onSiteSearchChange('')}
                className="px-3 py-1.5 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border shadow-brutal-sm font-mono text-[11px] font-bold uppercase text-gold-ink transition-colors"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredFaqItems.map((item) => (
                <details
                  key={`${item.question}-${normalizedQuery.length > 0}`}
                  open={normalizedQuery.length > 0 ? true : undefined}
                  className="group rounded-lg bg-surface border-2 border-ink-border shadow-brutal-sm px-4 py-3"
                >
                  <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-bold text-cream">
                    <span>{highlightMatch(item.question, siteSearchQuery)}</span>
                    <ChevronDown className="w-4 h-4 text-cream group-open:rotate-180 transition-transform shrink-0" />
                  </summary>
                  <p className="mt-2 pt-2 border-t-2 border-border-subtle text-xs text-secondary leading-relaxed pr-4">
                    {highlightMatch(item.answer, siteSearchQuery)}
                  </p>
                </details>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Floating Neo-Brutalist Back to Top Button */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to Top"
        className={`fixed right-5 z-30 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border shadow-brutal text-xs font-bold uppercase text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all print-hide ${
          cookieBannerVisible ? 'bottom-36 sm:bottom-6' : 'bottom-6'
        } ${
          showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-3.5 h-3.5" />
        <span>Back to Top</span>
      </button>
    </main>
  );
};
