import crypto from 'crypto';
import WebSocket from 'ws';
import {
  MAX_MESSAGE_LENGTH,
  MAX_USERNAME_LENGTH,
  ServerMessage,
  User,
  WS_CLOSE_POLICY_VIOLATION,
} from '../../shared/types';
import { TokenBucketRateLimiter } from './rateLimiter';

export interface ExtendedWebSocket extends WebSocket {
  id: string;
  isAlive: boolean;
  isKicked: boolean;
  username: string | null;
  roomId: string | null;
  joinedAt: number | null;
  rateLimiter: TokenBucketRateLimiter;
}

/**
 * Strips control characters, collapses internal spacing, and trims whitespace.
 */
export function sanitizeUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length === 0 || cleaned.length > MAX_USERNAME_LENGTH) {
    return null;
  }
  return cleaned;
}

/**
 * Manages active rooms in O(1) via Map<roomId, Set<ExtendedWebSocket>>,
 * participant lists, typing broadcasts, and automatic empty-room cleanup.
 */
export class RoomManager {
  private readonly rooms = new Map<string, Set<ExtendedWebSocket>>();

  public send(ws: WebSocket, payload: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  public sendError(ws: WebSocket, message: string): void {
    this.send(ws, { type: 'ERROR', message });
  }

  public createRoom(ws: ExtendedWebSocket, rawUsername: unknown): void {
    const username = sanitizeUsername(rawUsername);
    if (!username) {
      this.sendError(
        ws,
        `Username must be between 1 and ${MAX_USERNAME_LENGTH} characters.`
      );
      return;
    }

    if (ws.roomId) {
      this.leaveRoom(ws);
    }

    const roomId = crypto.randomUUID();
    const roomSet = new Set<ExtendedWebSocket>([ws]);
    this.rooms.set(roomId, roomSet);

    ws.roomId = roomId;
    ws.username = username;
    ws.joinedAt = Date.now();

    this.send(ws, {
      type: 'ROOM_JOINED',
      roomId,
      users: this.getUsersInRoom(roomId),
    });
  }

  public joinRoom(
    ws: ExtendedWebSocket,
    rawRoomId: unknown,
    rawUsername: unknown
  ): void {
    const username = sanitizeUsername(rawUsername);
    if (!username) {
      this.sendError(
        ws,
        `Username must be between 1 and ${MAX_USERNAME_LENGTH} characters.`
      );
      return;
    }

    if (typeof rawRoomId !== 'string') {
      this.sendError(ws, 'A valid Room ID is required.');
      return;
    }

    const roomId = rawRoomId.trim();
    if (!roomId) {
      this.sendError(ws, 'Room ID cannot be empty.');
      return;
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      this.sendError(
        ws,
        'Room not found. Double-check the Room ID or create a new room.'
      );
      return;
    }

    // Ensure unique username (case-insensitive) inside the room so typing & sender badges stay unambiguous
    for (const member of room) {
      if (
        member !== ws &&
        member.username &&
        member.username.toLowerCase() === username.toLowerCase()
      ) {
        this.sendError(
          ws,
          `The username "${username}" is already taken in this room. Choose another name.`
        );
        return;
      }
    }

    if (ws.roomId && ws.roomId !== roomId) {
      this.leaveRoom(ws);
    }

    room.add(ws);
    ws.roomId = roomId;
    ws.username = username;
    ws.joinedAt = Date.now();

    const users = this.getUsersInRoom(roomId);

    this.send(ws, {
      type: 'ROOM_JOINED',
      roomId,
      users,
    });

    this.broadcastToRoom(roomId, { type: 'USER_LIST_UPDATE', users }, ws);

    this.broadcastToRoom(roomId, {
      type: 'NEW_MESSAGE',
      id: crypto.randomUUID(),
      sender: 'System',
      content: `${username} joined the room`,
      timestamp: Date.now(),
      isSystem: true,
    });
  }

  public sendMessage(ws: ExtendedWebSocket, rawContent: unknown): void {
    if (ws.isKicked || ws.readyState !== WebSocket.OPEN) {
      return;
    }

    if (!ws.roomId || !ws.username) {
      this.sendError(ws, 'You must join a room before sending messages.');
      return;
    }

    const decision = ws.rateLimiter.consume(1);
    if (decision === 'WARN') {
      this.sendError(ws, 'Slow down! You are sending messages too fast.');
      return;
    }

    if (decision === 'KICK') {
      ws.isKicked = true;
      this.sendError(ws, 'Disconnected for spamming.');
      this.leaveRoom(ws);
      ws.close(WS_CLOSE_POLICY_VIOLATION, 'Rate limit exceeded');
      return;
    }

    if (typeof rawContent !== 'string') {
      this.sendError(ws, 'Message content must be a string.');
      return;
    }

    const content = rawContent.trim();
    if (content.length === 0) {
      this.sendError(ws, 'Cannot send an empty message.');
      return;
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      this.sendError(
        ws,
        `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH.toLocaleString()} characters.`
      );
      return;
    }

    this.broadcastToRoom(ws.roomId, {
      type: 'NEW_MESSAGE',
      id: crypto.randomUUID(),
      sender: ws.username,
      content,
      timestamp: Date.now(),
    });
  }

  public setTyping(ws: ExtendedWebSocket, isTyping: unknown): void {
    if (!ws.roomId || !ws.username || typeof isTyping !== 'boolean') {
      return;
    }

    this.broadcastToRoom(
      ws.roomId,
      {
        type: 'USER_TYPING',
        username: ws.username,
        isTyping,
      },
      ws
    );
  }

  public leaveRoom(ws: ExtendedWebSocket): void {
    const roomId = ws.roomId;
    const username = ws.username;
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    ws.roomId = null;
    ws.username = null;
    ws.joinedAt = null;

    if (!room) return;

    room.delete(ws);

    if (room.size === 0) {
      this.rooms.delete(roomId);
      return;
    }

    if (username) {
      this.broadcastToRoom(roomId, {
        type: 'USER_TYPING',
        username,
        isTyping: false,
      });

      this.broadcastToRoom(roomId, {
        type: 'USER_LIST_UPDATE',
        users: this.getUsersInRoom(roomId),
      });

      this.broadcastToRoom(roomId, {
        type: 'NEW_MESSAGE',
        id: crypto.randomUUID(),
        sender: 'System',
        content: `${username} left the room`,
        timestamp: Date.now(),
        isSystem: true,
      });
    }
  }

  public getStats(): { rooms: number; clients: number } {
    let clients = 0;
    for (const room of this.rooms.values()) {
      clients += room.size;
    }
    return { rooms: this.rooms.size, clients };
  }

  private getUsersInRoom(roomId: string): User[] {
    const room = this.rooms.get(roomId);
    if (!room) return [];

    const users: User[] = [];
    for (const member of room) {
      if (member.username) {
        users.push({
          id: member.id,
          username: member.username,
          joinedAt: member.joinedAt ?? Date.now(),
        });
      }
    }
    return users.sort((a, b) => a.joinedAt - b.joinedAt);
  }

  private broadcastToRoom(
    roomId: string,
    payload: ServerMessage,
    exclude?: ExtendedWebSocket
  ): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const encoded = JSON.stringify(payload);
    for (const client of room) {
      if (client !== exclude && client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  }
}
