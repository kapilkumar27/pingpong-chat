# PingPong — Real-Time Multi-Room WebSocket Chat

A production-grade, real-time multi-room chat application built with **TypeScript**, **React**, **Tailwind CSS**, and **raw WebSockets (`ws`)**. Designed with a tactile brutalist-dark aesthetic (Charcoal Dark & Warm Espresso themes) extracted into [`DESIGN.md`](./DESIGN.md).

---

## Architecture Overview

```mermaid
flowchart LR
    subgraph Clients["Browser Clients (React + Vite + Tailwind)"]
        C1["Client A (Lobby / ChatRoom)"]
        C2["Client B (?room=UUID Invite)"]
    end

    subgraph Shared["Shared Contract (shared/types.ts)"]
        T["Discriminated Unions:\nClientMessage | ServerMessage"]
    end

    subgraph Server["Node.js + ws Server (:8080)"]
        HTTP["HTTP Server\nGET /health"]
        WSS["WebSocketServer\nJSON.parse try/catch"]
        HB["30s Ping/Pong Heartbeat\nterminate() dead sockets"]
        RL["TokenBucketRateLimiter\n5 msg / sec per socket"]
        RM["RoomManager\nMap<roomId, Set<ExtendedWebSocket>>"]
    end

    C1 <-->|"WS Frames"| WSS
    C2 <-->|"WS Frames"| WSS
    WSS --> RL --> RM
    HB -->|"ws.ping() / pong"| WSS
    HTTP --- WSS
    Shared -.->|"Compile-time type safety"| Clients
    Shared -.->|"Compile-time type safety"| Server
```

### Real-Time Event & Heartbeat Flow

```mermaid
sequenceDiagram
    participant A as Client A
    participant S as PingPong Server (ws)
    participant B as Client B

    A->>S: { type: "CREATE_ROOM", username: "Alice" }
    S-->>A: { type: "ROOM_JOINED", roomId: "<uuid>", users: [Alice] }
    Note over A,B: Alice shares ?room=<uuid> invite link
    B->>S: { type: "JOIN_ROOM", roomId: "<uuid>", username: "Bob" }
    S-->>B: { type: "ROOM_JOINED", roomId: "<uuid>", users: [Alice, Bob] }
    S-->>A: { type: "USER_LIST_UPDATE", users: [Alice, Bob] }
    S-->>A: { type: "NEW_MESSAGE", sender: "System", content: "Bob joined the room" }

    loop Every 30 seconds
        S->>A: WebSocket PING frame
        A-->>S: WebSocket PONG frame (isAlive = true)
        S->>B: WebSocket PING frame
        Note over S,B: If no PONG before next tick -> roomManager.leaveRoom(B) + B.terminate()
    end
```

---

## Monorepo Structure

```text
pingpong/
├── DESIGN.md                  # Visual tokens, theme CSS vars, typography & layout specs
├── README.md                  # Architecture, setup, heartbeat & rate-limiting docs
├── package.json               # Root convenience scripts
├── shared/
│   └── types.ts               # Strict discriminated unions for WS events & shared constants
├── server/                    # Node.js + TypeScript + raw `ws` backend
│   ├── src/
│   │   ├── index.ts           # HTTP /health endpoint, WS server, 30s heartbeat, JSON guard
│   │   ├── roomManager.ts     # O(1) Map<string, Set<ExtendedWebSocket>>, UUID rooms, cleanup
│   │   └── rateLimiter.ts     # Per-socket Token-Bucket rate limiter (5 msg/sec)
│   ├── package.json
│   └── tsconfig.json
└── client/                    # Vite + React + TypeScript + Tailwind CSS frontend
    ├── src/
    │   ├── components/        # BrandLogo, HeaderBar, Sidebar, Lobby, ChatRoom, UserList, MessageInput
    │   ├── hooks/             # useWebSocket with exponential-backoff auto-reconnect
    │   ├── App.tsx
    │   └── index.css          # Charcoal Dark & Warm Espresso theme variables
    ├── tailwind.config.js
    ├── package.json
    └── tsconfig.json
```

---

## Deep Dive: Core Backend Safeguards

### 1. 30-Second Ping/Pong Heartbeat (Ghost-User Prevention)
Browsers or mobile networks can drop TCP connections silently without sending a clean WebSocket `close` frame. To prevent "ghost users" from lingering in participant lists or leaking empty rooms:
- Each socket is initialized with `ws.isAlive = true`.
- Every `30,000 ms`, the server iterates over `wss.clients`:
  - If `ws.isAlive === false`, the socket missed the previous heartbeat cycle: the server calls `roomManager.leaveRoom(ws)` (removing the user, notifying active peers, and deleting the room if empty) and forcefully calls `ws.terminate()`.
  - Otherwise, it resets `ws.isAlive = false` and sends a native protocol-level `ws.ping()`.
- When the client's network stack replies with a `pong` frame, the `ws.on('pong')` listener restores `ws.isAlive = true`.

### 2. Per-Socket Token-Bucket Rate Limiter (`3 msg / 2s`, Warn-Then-Kick)
To protect rooms from message flooding and automatically evict abusive clients:
- Each connected socket owns an isolated `TokenBucketRateLimiter` attached directly to `ExtendedWebSocket` (`capacity = 3`, `windowMs = 2000`, `maxStrikes = 3`, `burstKickThreshold = 10`).
- On every `SEND_MESSAGE` frame, `consume(1)` refills elapsed tokens and evaluates the request:
  - **1st & 2nd violations**: the message is dropped and the server sends `{ type: "ERROR", message: "Slow down! You are sending messages too fast." }`.
  - **3rd violation (or `> 10` messages within 2 seconds)**: the server sends `{ type: "ERROR", message: "Disconnected for spamming." }`, cleans up the user's room membership (`leaveRoom`), and immediately closes the socket with WebSocket policy code `1008` (`Rate limit exceeded`).
  - On the client, receiving close code `1008` halts auto-reconnection, returns the user to the Lobby, and displays the disconnect reason banner.

### 3. Input Sanitization & Malformed Frame Resilience
- Every incoming WebSocket frame is parsed inside a `try/catch` wrapper; malformed JSON returns an `ERROR` frame instead of throwing an unhandled exception.
- Usernames are trimmed, stripped of control characters, validated (`1–24` chars), and checked for case-insensitive uniqueness per room.
- Messages are trimmed and enforced to `<= 1,000` characters (`MAX_MESSAGE_LENGTH`).

---

## WebSocket Event Contract (`shared/types.ts`)

| Direction | Event `type` | Payload Fields |
| :--- | :--- | :--- |
| Client → Server | `CREATE_ROOM` | `username: string` |
| Client → Server | `JOIN_ROOM` | `roomId: string`, `username: string` |
| Client → Server | `SEND_MESSAGE` | `content: string` |
| Client → Server | `TYPING_STATE` | `isTyping: boolean` |
| Client → Server | `LEAVE_ROOM` | *(none)* |
| Server → Client | `ROOM_JOINED` | `roomId: string`, `users: User[]` |
| Server → Client | `USER_LIST_UPDATE` | `users: User[]` |
| Server → Client | `NEW_MESSAGE` | `id: string`, `sender: string`, `content: string`, `timestamp: number`, `isSystem?: boolean` |
| Server → Client | `USER_TYPING` | `username: string`, `isTyping: boolean` |
| Server → Client | `ERROR` | `message: string` |

---

## Getting Started

### Prerequisites
- Node.js `>= 18`
- npm `>= 9`

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Run in Development
Start the WebSocket backend (`:8080`) and Vite frontend (`:5173`) in separate terminals:
```bash
# Terminal 1 — Backend
npm run dev:server

# Terminal 2 — Frontend
npm run dev:client
```

Open `http://localhost:5173` in two browser tabs to test room creation, `?room=<id>` invite links, real-time messaging, debounced typing indicators, and rate limiting.

### 3. Typecheck & Production Build
```bash
npm run typecheck
npm run build
```

### 4. Health Check Endpoint
```bash
curl http://localhost:8080/health
```
Returns active room count, connected client count, uptime, and heartbeat interval metadata.
