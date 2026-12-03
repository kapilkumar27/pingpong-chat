import React, { useEffect, useRef } from 'react';
import { LogOut, Menu, Moon, Search, Sun, Users, X } from 'lucide-react';
import { ConnectionStatus } from '../hooks/useWebSocket';
import { CopyButton } from './CopyButton';

export type ThemeMode = 'dark' | 'light';

interface HeaderBarProps {
  roomId: string | null;
  inviteUrl: string;
  userCount: number;
  connectionStatus: ConnectionStatus;
  theme: ThemeMode;
  siteSearchQuery: string;
  siteSearchFocusTrigger: number;
  onSiteSearchChange: (value: string) => void;
  onNavigateSection: (sectionId: string) => void;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenTabletSidebar: () => void;
  onCopyError: (msg: string) => void;
  onLeaveRoom: () => void;
}

const KEYCAP_CLASS =
  'inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-surface border-2 border-ink-border shadow-[1px_1px_0px_var(--shadow-ink)] font-mono text-[10px] font-bold leading-none text-cream';

export const HeaderBar: React.FC<HeaderBarProps> = ({
  roomId,
  inviteUrl,
  userCount,
  connectionStatus,
  theme,
  siteSearchQuery,
  siteSearchFocusTrigger,
  onSiteSearchChange,
  onNavigateSection,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenTabletSidebar,
  onCopyError,
  onLeaveRoom,
}) => {
  const siteSearchRef = useRef<HTMLInputElement>(null);
  const isConnected = connectionStatus === 'connected';

  useEffect(() => {
    if (siteSearchFocusTrigger > 0) {
      siteSearchRef.current?.focus();
    }
  }, [siteSearchFocusTrigger]);

  return (
    <header className="sticky top-0 z-40 h-12 shrink-0 bg-surface border-b-2 border-ink-border px-3 sm:px-5 flex items-center justify-between gap-2.5 print-hide">
      {/* Left: Mobile Menu + Lobby Nav / Room Breadcrumb + Shortcut Keycaps */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
          aria-label="Open mobile menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {roomId ? (
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-cream truncate">
            {`ROOM / ${roomId.slice(0, 8)}`}
          </span>
        ) : (
          <nav
            aria-label="Section shortcuts"
            className="hidden md:flex items-center gap-1"
          >
            {[
              { id: 'arena', label: 'Arena' },
              { id: 'faq', label: 'FAQ' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateSection(item.id)}
                className="px-2.5 py-1 rounded-md border-2 border-transparent hover:border-ink-border hover:bg-gold hover:text-gold-ink font-mono text-[11px] font-bold uppercase tracking-wider text-cream transition-all"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* Tactile Shortcut Keycap Cluster */}
        <div className="hidden lg:flex items-center gap-3.5 pl-3 border-l-2 border-ink-border text-[11px] font-semibold text-secondary">
          <span className="inline-flex items-center gap-1">
            <kbd className={KEYCAP_CLASS}>Ctrl</kbd>
            <kbd className={KEYCAP_CLASS}>K</kbd>
            <span className="ml-0.5">search</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className={KEYCAP_CLASS}>Enter</kbd>
            <span>{roomId ? 'send' : 'create / join'}</span>
          </span>
        </div>
      </div>

      {/* Right: Lobby Search / Room Actions / Status Pill / Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        {!roomId && (
          <div className="hidden md:flex items-center relative w-56 lg:w-64">
            <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={siteSearchRef}
              type="text"
              value={siteSearchQuery}
              onChange={(e) => onSiteSearchChange(e.target.value)}
              placeholder="Search specs & FAQ"
              aria-label="Search features and FAQ"
              className="w-full pl-8 pr-16 py-1 rounded-md bg-surface border-2 border-ink-border text-xs font-medium text-cream placeholder:text-muted transition-colors"
            />
            {siteSearchQuery ? (
              <button
                type="button"
                onClick={() => onSiteSearchChange('')}
                aria-label="Clear site search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-cream transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-0.5"
              >
                <kbd className={KEYCAP_CLASS}>Ctrl</kbd>
                <kbd className={KEYCAP_CLASS}>K</kbd>
              </span>
            )}
          </div>
        )}

        {roomId && (
          <>
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              aria-label="Open mobile participants menu"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{userCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenTabletSidebar}
              className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{userCount}</span>
            </button>

            <CopyButton
              text={inviteUrl}
              label="Copy Invite Link"
              ariaLabel="Copy Invite Link"
              variant="secondary"
              className="hidden md:inline-flex"
              onCopyError={onCopyError}
            />

            <button
              type="button"
              onClick={onLeaveRoom}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-danger-bg border-2 border-danger-border shadow-brutal-sm text-xs font-bold text-danger-text hover:brightness-105 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave</span>
            </button>
          </>
        )}

        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase tracking-wider border-2 shadow-brutal-sm ${
            isConnected
              ? 'bg-status-connected border-status-connected-border text-status-connected-text'
              : connectionStatus === 'disconnected'
                ? 'bg-danger-bg border-danger-border text-danger-text'
                : 'bg-status-reconnecting border-status-reconnecting-border text-status-reconnecting-text animate-pulse'
          }`}
          role="status"
          aria-live="polite"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isConnected
                ? 'bg-status-connected-dot animate-pulse'
                : connectionStatus === 'disconnected'
                  ? 'bg-danger-text'
                  : 'bg-status-reconnecting-dot animate-ping'
            }`}
          />
          <span>
            {isConnected
              ? 'Connected'
              : connectionStatus === 'disconnected'
                ? 'Disconnected'
                : 'Reconnecting...'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={
            theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'
          }
          className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-cream hover:bg-gold hover:text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
          aria-label="Toggle dark mode"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
};
