import React from 'react';
import {
  Activity,
  ChevronRight,
  Hash,
  Home,
  KeyRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { User } from '../../../shared/types';
import { BrandLogo } from './BrandLogo';
import { CopyButton } from './CopyButton';
import { UserList } from './UserList';

interface SidebarProps {
  collapsed: boolean;
  tabletOpen: boolean;
  roomId: string | null;
  inviteUrl: string;
  currentUsername: string;
  users: User[];
  typingUsers: string[];
  recentRooms: string[];
  onToggleCollapse: () => void;
  onCloseTablet: () => void;
  onQuickJoinRoom: (roomId: string) => void;
  onTriggerCreateFocus: () => void;
  onCopyError: (msg: string) => void;
  onLeaveRoom: () => void;
}

const PROTOCOL_SPECS = [
  {
    label: 'Heartbeat',
    value: '30s',
    tile: 'bg-[#4ADE80] text-[#111111]',
    Icon: Activity,
  },
  {
    label: 'Rate Limit',
    value: '3/2s',
    tile: 'bg-[#F6D345] text-[#111111]',
    Icon: ShieldAlert,
  },
  {
    label: 'Max Length',
    value: '1000',
    tile: 'bg-[#60A5FA] text-[#111111]',
    Icon: Hash,
  },
  {
    label: 'Room IDs',
    value: 'UUID',
    tile: 'bg-[#C084FC] text-[#111111]',
    Icon: KeyRound,
  },
];

const KEYCAP_CLASS =
  'px-1 py-0.5 rounded bg-recessed border border-ink-border font-mono text-[9px] font-bold leading-none text-cream';

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  tabletOpen,
  roomId,
  inviteUrl,
  currentUsername,
  users,
  typingUsers,
  recentRooms,
  onToggleCollapse,
  onCloseTablet,
  onQuickJoinRoom,
  onTriggerCreateFocus,
  onCopyError,
  onLeaveRoom,
}) => {
  const triggerSearchShortcut = () => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })
    );
  };

  const sidebarBody = (isOverlay: boolean) => {
    const isCompact = !isOverlay && collapsed;

    return (
      <div className="flex flex-col h-full bg-sidebar border-r-2 border-ink-border">
        {/* Top Brand Row */}
        <div
          className={`h-12 px-3 border-b-2 border-ink-border bg-surface flex items-center shrink-0 ${
            isCompact ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <BrandLogo collapsed={isCompact} />

          {isOverlay ? (
            <button
              type="button"
              onClick={onCloseTablet}
              className="p-1.5 rounded-md border-2 border-ink-border bg-surface text-cream hover:bg-recessed transition-colors"
              aria-label="Close sidebar drawer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-md border-2 border-ink-border bg-surface text-cream hover:bg-recessed shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {isCompact && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-md border-2 border-ink-border bg-surface text-cream hover:bg-recessed shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {roomId ? (
            !isCompact ? (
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
              <div className="flex flex-col items-center gap-1.5 pt-1">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-gold border-2 border-ink-border text-gold-ink shadow-brutal-sm tabular-nums">
                  {users.length}
                </span>
                <span className="font-mono text-[9px] font-bold uppercase text-muted">
                  Online
                </span>
              </div>
            )
          ) : (
            <>
              {/* Sidebar Search Trigger + Active Lobby Link */}
              <div className="space-y-2">
                {!isCompact && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerSearchShortcut();
                      if (isOverlay) onCloseTablet();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm text-xs font-semibold text-secondary hover:text-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <Search className="w-3.5 h-3.5 shrink-0" />
                      <span>Search specs</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <kbd className={KEYCAP_CLASS}>Ctrl</kbd>
                      <kbd className={KEYCAP_CLASS}>K</kbd>
                    </span>
                  </button>
                )}

                <nav className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerCreateFocus();
                      if (isOverlay) onCloseTablet();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md bg-active text-active-ink border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-left active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    <Home className="w-4 h-4 shrink-0" />
                    {!isCompact && <span>Lobby</span>}
                  </button>
                </nav>
              </div>

              {!isCompact && (
                <>
                  <div className="pt-3 border-t-2 border-ink-border space-y-1.5">
                    <span className="block px-1 font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                      Protocol
                    </span>
                    <div className="space-y-1">
                      {PROTOCOL_SPECS.map(({ label, value, tile, Icon }) => (
                        <div
                          key={label}
                          className="flex items-center justify-between px-2 py-1.5 rounded-md border-2 border-transparent hover:border-ink-border hover:bg-surface text-xs font-semibold text-cream transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded border-2 border-ink-border flex items-center justify-center shrink-0 ${tile}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span>{label}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-muted tabular-nums">
                            <span>{value}</span>
                            <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {recentRooms.length > 0 && (
                    <div className="pt-3 border-t-2 border-ink-border space-y-1.5">
                      <span className="block px-1 font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                        Recent Rooms
                      </span>
                      <div className="space-y-1.5">
                        {recentRooms.map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              onQuickJoinRoom(id);
                              if (isOverlay) onCloseTablet();
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-surface border-2 border-ink-border hover:bg-gold hover:text-gold-ink shadow-brutal-sm text-left active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                          >
                            <span className="font-mono text-[11px] font-bold truncate">
                              {id}
                            </span>
                            <Sparkles className="w-3 h-3 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Footer CTA Section */}
        <div className="p-3 border-t-2 border-ink-border bg-surface space-y-2 shrink-0">
          {roomId ? (
            <>
              <CopyButton
                text={inviteUrl}
                label={isCompact ? undefined : 'Copy Invite Link'}
                copiedLabel={isCompact ? undefined : 'Copied!'}
                ariaLabel="Copy Invite Link"
                variant="primary"
                className="w-full"
                onCopyError={onCopyError}
              />

              <button
                type="button"
                onClick={() => {
                  onLeaveRoom();
                  if (isOverlay) onCloseTablet();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-danger-bg border-2 border-danger-border shadow-brutal-sm text-xs font-bold text-danger-text active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                {!isCompact && <span>Leave Room</span>}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                onTriggerCreateFocus();
                if (isOverlay) onCloseTablet();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              {!isCompact && <span>Create New Room</span>}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sticky sidebar (>= 1024px) */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 print-hide ${
          collapsed ? 'w-[64px]' : 'w-[248px]'
        }`}
      >
        {sidebarBody(false)}
      </aside>

      {/* Tablet slide-over drawer (768px - 1023px) */}
      {tabletOpen && (
        <div className="fixed inset-0 z-50 hidden md:flex lg:hidden print-hide">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseTablet}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full border-r-2 border-ink-border">
            {sidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
