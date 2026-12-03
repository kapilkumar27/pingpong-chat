import React from 'react';
import { User } from '../../../shared/types';

interface UserListProps {
  users: User[];
  currentUsername: string;
  typingUsers: string[];
}

const AVATAR_COLORS = [
  'bg-[#F6D345] text-[#111111]',
  'bg-[#60A5FA] text-[#111111]',
  'bg-[#4ADE80] text-[#111111]',
  'bg-[#FB7185] text-[#111111]',
  'bg-[#C084FC] text-[#111111]',
  'bg-[#FB923C] text-[#111111]',
];

function avatarClassFor(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export const UserList: React.FC<UserListProps> = ({
  users,
  currentUsername,
  typingUsers,
}) => {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
          Participants
        </span>
        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-surface border-2 border-ink-border text-cream tabular-nums">
          {users.length}
        </span>
      </div>

      {users.length === 0 ? (
        <p className="text-xs text-muted px-1 py-2">Waiting for participants...</p>
      ) : (
        <ul className="space-y-1.5">
          {users.map((user) => {
            const isSelf =
              user.username.toLowerCase() === currentUsername.toLowerCase();
            const isTyping = typingUsers.includes(user.username);

            return (
              <li
                key={user.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border-2 border-ink-border transition-colors ${
                  isSelf
                    ? 'bg-gold text-[#111111] shadow-brutal-sm'
                    : 'bg-surface text-cream'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-6 h-6 rounded border-2 border-[#111111] flex items-center justify-center text-xs font-bold shrink-0 ${avatarClassFor(
                      user.username
                    )}`}
                  >
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold truncate">
                        {user.username}
                      </span>
                      {isSelf && (
                        <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#111111] text-white font-bold leading-none">
                          You
                        </span>
                      )}
                    </div>
                    {isTyping && (
                      <span className="block font-mono text-[10px] font-bold animate-pulse">
                        typing...
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className="w-2.5 h-2.5 rounded-full bg-status-connected border border-[#111111] shrink-0"
                  title="Online"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
