export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_USERNAME_LENGTH = 24;
export const HEARTBEAT_INTERVAL_MS = 30_000;
export const RATE_LIMIT_MAX_MESSAGES = 3;
export const RATE_LIMIT_WINDOW_MS = 2000;
export const RATE_LIMIT_MAX_STRIKES = 3;
export const RATE_LIMIT_BURST_KICK_THRESHOLD = 10;
export const WS_CLOSE_POLICY_VIOLATION = 1008;

export interface User {
  id: string;
  username: string;
  joinedAt: number;
}

export type ClientMessage =
  | { type: 'CREATE_ROOM'; username: string }
  | { type: 'JOIN_ROOM'; roomId: string; username: string }
  | { type: 'SEND_MESSAGE'; content: string }
  | { type: 'TYPING_STATE'; isTyping: boolean }
  | { type: 'LEAVE_ROOM' };

export type ServerMessage =
  | { type: 'ROOM_JOINED'; roomId: string; users: User[] }
  | { type: 'USER_LIST_UPDATE'; users: User[] }
  | {
      type: 'NEW_MESSAGE';
      id: string;
      sender: string;
      content: string;
      timestamp: number;
      isSystem?: boolean;
    }
  | { type: 'USER_TYPING'; username: string; isTyping: boolean }
  | { type: 'ERROR'; message: string };
