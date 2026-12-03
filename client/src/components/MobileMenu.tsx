import React from 'react';
import {
  Compass,
  HelpCircle,
  LogOut,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { User } from '../../../shared/types';
import { BrandLogo } from './BrandLogo';
import { CopyButton } from './CopyButton';
import { ThemeMode } from './HeaderBar';
import { UserList } from './UserList';

interface MobileMenuProps {
  open: boolean;
  roomId: string | null;
  inviteUrl: string;
  currentUsername: string;
  users: User[];
  typingUsers: string[];
  theme: ThemeMode;
  siteSearchQuery: string;
  onClose: () => void;
  onToggleTheme: () => void;
  onSiteSearchChange: (value: string) => void;
  onNavigateSection: (sectionId: string) => void;
  onTriggerCreateFocus: () => void;
  onCopyError: (msg: string) => void;
  onLeaveRoom: () => void;
}

const NAV_SECTIONS = [
  { id: 'arena', label: 'Arena', Icon: Compass },
  { id: 'recent', label: 'Recent Rooms', Icon: Sparkles },
  { id: 'faq', label: 'FAQ', Icon: HelpCircle },
];

export const MobileMenu: React.FC<MobileMenuProps> = ({
  open,
  roomId,
  inviteUrl,
  currentUsername,
  users,
  typingUsers,
  theme,
  siteSearchQuery,
  onClose,
  onToggleTheme,
  onSiteSearchChange,
  onNavigateSection,
  onTriggerCreateFocus,
  onCopyError,
  onLeaveRoom,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex print-hide"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile menu"
    >
      <div
        className="fixed inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <nav className="relative z-10 w-[288px] max-w-[85vw] h-full bg-sidebar border-r-2 border-ink-border flex flex-col">
        {/* Top Row */}
        <div className="h-12 px-4 border-b-2 border-ink-border bg-surface flex items-center justify-between gap-2 shrink-0">
          <BrandLogo />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md border-2 border-ink-border bg-surface text-cream hover:bg-recessed transition-colors"
            aria-label="Close mobile menu"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {roomId ? (
            <div className="space-y-4">
              <div className="p-2.5 rounded-lg bg-surface border-2 border-ink-border shadow-brutal-sm space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                    Active Room
                  </span>
                  <CopyButton
                    text={roomId}
                    ariaLabel="Copy Room ID"
                    variant="compact"
                    onCopyError={onCopyError}
                  />
                </div>
                <span className="block font-mono text-xs font-semibold text-cream break-all">
                  {roomId}
                </span>
              </div>

              <UserList
                users={users}
                currentUsername={currentUsername}
                typingUsers={typingUsers}
              />
            </div>
          ) : (
            <>
              {/* Mobile Site Search */}
              <div className="space-y-1.5">
                <label
                  htmlFor="mobile-site-search"
                  className="block font-mono text-[10px] font-bold uppercase tracking-widest text-muted"
                >
                  Search App &amp; FAQ
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="mobile-site-search"
                    type="text"
                    value={siteSearchQuery}
                    onChange={(e) => onSiteSearchChange(e.target.value)}
                    placeholder="Filter features or FAQ..."
                    className="w-full pl-8 pr-8 py-2 rounded-md bg-surface border-2 border-ink-border text-xs font-medium text-cream placeholder:text-muted transition-colors"
                  />
                  {siteSearchQuery && (
                    <button
                      type="button"
                      onClick={() => onSiteSearchChange('')}
                      aria-label="Clear mobile search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-cream"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Navigation Links */}
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                  Navigate
                </span>
                <div className="space-y-2">
                  {NAV_SECTIONS.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onNavigateSection(id);
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md bg-surface hover:bg-gold hover:text-gold-ink border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-cream text-left active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Theme Switcher Row */}
          <div className="pt-3 border-t-2 border-ink-border">
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-cream hover:bg-gold hover:text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              <span className="flex items-center gap-2">
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </span>
              <span className="font-mono text-[10px] uppercase">Switch</span>
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t-2 border-ink-border bg-surface space-y-2 shrink-0">
          {roomId ? (
            <>
              <CopyButton
                text={inviteUrl}
                label="Copy Invite Link"
                copiedLabel="Copied!"
                ariaLabel="Copy Invite Link"
                variant="primary"
                className="w-full"
                onCopyError={onCopyError}
              />

              <button
                type="button"
                onClick={() => {
                  onLeaveRoom();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-danger-bg border-2 border-danger-border shadow-brutal-sm text-xs font-bold text-danger-text active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Leave Room</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                onTriggerCreateFocus();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Create New Room</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
};
