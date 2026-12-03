# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Portfolio and resume reviewers**: Technical evaluators inspecting real-time systems engineering, WebSocket protocol discipline, and frontend UI craft in live browser sessions.
- **Developers and small teams**: Collaborators needing instant, no-signup ephemeral rooms via shareable invite URLs for quick discussions.

## Product Purpose

PingPong provides real-time, multi-room web chat over raw WebSockets (`ws`) with zero-account friction. A user picks a display name, spins up a cryptographic UUID room or opens a `?room=<roomId>` invite link, and exchanges messages with live participant presence, typing indicators, and printable transcripts.

## Positioning

Unlike database-backed chat clones or Socket.io wrappers, PingPong exposes a transparent, zero-database raw `ws` protocol with a strict shared TypeScript event contract, a 30-second Ping/Pong ghost-user heartbeat, and per-socket 3-messages-per-2-seconds warn-then-kick (`1008`) rate limiting—paired with a tactile light/dark design system.

## Operating Context

- **Environments**: Desktop (`>= 1024px`), tablet (`768px–1023px`), and mobile (`>= 375px`) web browsers, plus print/PDF export (`@media print`).
- **Local workflow**: Node.js `ws` backend on `:8080` (`npm run dev:server`) and Vite + React frontend on `:5173` (`npm run dev:client`).
- **Evaluation rituals**: Multi-tab live chat verification, URL query invite joining (`?room=`), keyboard navigation (`Tab`, `Ctrl+K`), and spam-protection stress checks.

## Capabilities and Constraints

- **Shared WebSocket contract**: Strictly typed discriminated unions in `shared/types.ts` (`CREATE_ROOM`, `JOIN_ROOM`, `SEND_MESSAGE`, `TYPING_STATE`, `LEAVE_ROOM` / `ROOM_JOINED`, `USER_LIST_UPDATE`, `NEW_MESSAGE`, `USER_TYPING`, `ERROR`).
- **WebSocket & backend isolation**: `client/src/hooks/useWebSocket.ts`, `server/`, and `shared/types.ts` protocol logic must remain untouched during UI token alignment.
- **Ephemeral memory**: Active rooms live in memory (`Map<roomId, Set<ExtendedWebSocket>>`) and are automatically deleted when the last user leaves; no messages are persisted server-side.
- **Browser storage**: `localStorage` is used strictly for non-tracking essentials (theme preference, recent room IDs, and storage notice acknowledgement).
- **Input & rate limits**: Usernames `1–24` chars (unique per room), messages `1–1,000` chars, rate limit `3` messages per `2` seconds (`3` strikes or `>10` messages in `2s` triggers close code `1008`).

## Brand Commitments

- **Name**: PingPong.
- **Visual authority**: Existing [DESIGN.md](DESIGN.md) tactile brutalist aesthetic—`Archivo Black` uppercase display headings, `Inter` UI copy, `JetBrains Mono` protocol metadata, `#907000` ochre-gold primary accent, `#202425` Charcoal Dark and `#F5F1E6` Warm Parchment Light surfaces, and the 2×2 geometric tile mark.

## Evidence on Hand

- Working TypeScript monorepo (`shared/`, `server/`, `client/`) verified with `tsc --noEmit` and `vite build`.
- Architecture and sequence diagrams in [README.md](README.md) and visual tokens in [DESIGN.md](DESIGN.md).
- No external customer testimonials, press, or third-party benchmarks exist; none may be fabricated.

## Product Principles

1. **Zero-friction entry**: Create a room or join an invite link in seconds without accounts, passwords, or onboarding walls.
2. **Transparent system state**: Surface live WebSocket connection status, participant typing, search matches, and rate-limit errors clearly without hiding protocol behavior.
3. **Predictable real-time safety**: Enforce validation and warn-then-kick protections consistently on every socket while isolating healthy peers.
4. **Ephemeral privacy by default**: Store no chat history on disk and use `localStorage` exclusively for local UI preferences.

## Accessibility & Inclusion

- Keyboard-first navigation with a Skip-to-Content anchor (`#main-content`), `Ctrl+K` search shortcut, and high-contrast `:focus-visible` outlines.
- ARIA `status` and `alert` live regions for WebSocket connection changes and rate-limit warnings.
- Accessible contrast across both Warm Parchment Light and Charcoal Dark themes, plus high-contrast `@media print` chat transcripts.
