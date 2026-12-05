import crypto from 'crypto';
import http from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import {
  ClientMessage,
  HEARTBEAT_INTERVAL_MS,
} from '../../shared/types';
import { TokenBucketRateLimiter } from './rateLimiter';
import { ExtendedWebSocket, RoomManager } from './roomManager';

const PORT = Number(process.env.PORT) || 8080;
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

function parseAllowedOrigins(rawOrigins?: string): Set<string> {
  const candidates = rawOrigins ? rawOrigins.split(',') : DEFAULT_ALLOWED_ORIGINS;
  const origins = new Set<string>();
  for (const entry of candidates) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        origins.add(parsed.origin);
      } else {
        console.warn(`Ignoring unsupported CORS origin protocol: "${trimmed}"`);
      }
    } catch {
      console.warn(`Ignoring invalid CORS origin entry: "${trimmed}"`);
    }
  }
  return origins;
}

const ALLOWED_ORIGINS = parseAllowedOrigins(process.env.CORS_ORIGINS);
const roomManager = new RoomManager();

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Origin not allowed' }));
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url ?? '').split('?')[0];
  if (req.method === 'GET' && reqPath === '/health') {
    const stats = roomManager.getStats();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        service: 'pingpong',
        uptimeSeconds: Math.floor(process.uptime()),
        rooms: stats.rooms,
        clients: stats.clients,
        heartbeatIntervalMs: HEARTBEAT_INTERVAL_MS,
      })
    );
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

const wss = new WebSocketServer({ server });

function parseClientMessage(raw: WebSocket.RawData): ClientMessage | null {
  try {
    const parsed: unknown = JSON.parse(raw.toString());
    if (!parsed || typeof parsed !== 'object' || !('type' in parsed)) {
      return null;
    }
    return parsed as ClientMessage;
  } catch {
    return null;
  }
}

wss.on('connection', (socket) => {
  const ws = socket as ExtendedWebSocket;
  ws.id = crypto.randomUUID();
  ws.isAlive = true;
  ws.isKicked = false;
  ws.username = null;
  ws.roomId = null;
  ws.joinedAt = null;
  ws.rateLimiter = new TokenBucketRateLimiter();

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    const msg = parseClientMessage(raw);
    if (!msg) {
      roomManager.sendError(ws, 'Malformed JSON frame received.');
      return;
    }

    switch (msg.type) {
      case 'CREATE_ROOM':
        roomManager.createRoom(ws, msg.username);
        break;
      case 'JOIN_ROOM':
        roomManager.joinRoom(ws, msg.roomId, msg.username);
        break;
      case 'SEND_MESSAGE':
        roomManager.sendMessage(ws, msg.content);
        break;
      case 'TYPING_STATE':
        roomManager.setTyping(ws, msg.isTyping);
        break;
      case 'LEAVE_ROOM':
        roomManager.leaveRoom(ws);
        break;
      default:
        roomManager.sendError(ws, 'Unsupported WebSocket event type.');
        break;
    }
  });

  ws.on('close', () => {
    roomManager.leaveRoom(ws);
  });

  ws.on('error', () => {
    roomManager.leaveRoom(ws);
  });
});

// 30-second Ping/Pong heartbeat to evict dead sockets and prevent ghost users
const heartbeatInterval = setInterval(() => {
  for (const client of wss.clients) {
    const ws = client as ExtendedWebSocket;
    if (!ws.isAlive) {
      roomManager.leaveRoom(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, HEARTBEAT_INTERVAL_MS);

wss.on('close', () => {
  clearInterval(heartbeatInterval);
});

server.listen(PORT, () => {
  console.log(`PingPong WebSocket server listening on http://localhost:${PORT}`);
});
