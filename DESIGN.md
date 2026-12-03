# PingPong Design System (`DESIGN.md`)

This document captures the exact visual tokens, typography, borders, shadows, spacing, and layout structure extracted from the attached reference screenshots and adapted for **PingPong**, a real-time multi-room WebSocket chat application.

---

## 1. Visual Aesthetic & Theme Architecture

The UI uses a **tactile brutalist-dark** aesthetic characterized by:
- Deep matte charcoal (default) or warm espresso surfaces
- Warm antique-gold (`1px`) hairline borders around interactive cards and inputs
- Rich ochre-gold (`#907000`) hero containers and primary CTAs
- Bold, condensed uppercase display headlines (`Archivo Black`) with tilted ochre-gold highlight blocks
- Crisp `3px 3px 0px` hard offset micro-shadows on primary cards and buttons
- Monospace (`JetBrains Mono`) keyboard hints, status pills, protocol badges, and room IDs

Two themes are supported via `[data-theme]` CSS custom properties on `<html>`:
1. **Charcoal Dark** (`data-theme="charcoal"`, default — matches reference images 2, 3, and 4)
2. **Warm Espresso** (`data-theme="espresso"` — matches reference image 1)

---

## 2. Color Palette & CSS Variables

### Surface & Border Tokens

| Token | CSS Variable | Charcoal Dark (Default) | Warm Espresso | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Canvas | `--bg-canvas` | `#202425` | `#312817` | Main viewport & chat feed background |
| Sidebar | `--bg-sidebar` | `#232728` | `#38301D` | Left navigation / participant rail |
| Surface | `--bg-surface` | `#25292A` | `#3D341F` | Top header bar, protocol cards, peer chat bubbles |
| Recessed | `--bg-recessed` | `#191C1D` | `#261F12` | Inputs, `<kbd>` shortcut tags, system notification pills |
| Active Nav | `--bg-active` | `#393728` | `#473D22` | Active sidebar item highlight |
| Subtle Border | `--border-subtle` | `#3E3A2C` | `#574A2B` | Dividers, horizontal rules, sidebar borders |
| Accent Border | `--border-accent` | `#6B5816` | `#7A6212` | Card frames, inputs, outline buttons, peer bubble borders |

### Brand, Status & Semantic Tokens (Shared Across Themes)

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| Primary Ochre Gold | `#907000` | Hero action card, primary CTA buttons, own message bubbles |
| Primary Gold Hover | `#A68200` | Hover state for gold primary actions |
| Gold Highlight / Soft | `#948329` / `#B59018` | Tilted headline highlight box, own bubble border |
| Connected Pill Bg | `#258D6A` | Live WebSocket `CONNECTED` status pill (matches `LOCAL` badge) |
| Connected Dot | `#7DF0C4` | Animated pulse indicator inside `CONNECTED` pill |
| Connected Text | `#EAFBF4` | Text inside `CONNECTED` pill |
| Reconnecting Pill Bg | `#8F6A10` | `RECONNECTING...` status pill |
| Reconnecting Dot | `#FCD34D` | Animated pulse indicator inside `RECONNECTING...` pill |
| Danger / Error Bg | `#322326` | Rate-limit / validation error banners & `Leave Room` hover |
| Danger / Error Border | `#C43E3E` | Destructive button & alert border (matches `Erase all local data`) |
| Danger / Error Text | `#F87171` | Error text & destructive icons |

### Text Hierarchy

| Token | CSS Variable | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Primary Cream | `--text-cream` | `#EAE5D7` | Display headlines, active labels, message body text |
| Secondary | `--text-secondary` | `#A8A498` | Subtitles, descriptions, inactive sidebar items |
| Muted | `--text-muted` | `#7B786F` | Timestamps, section headers (`PROTOCOL`, `PARTICIPANTS`), counters |
| Dark Ink (on Gold) | `#1B1708` / `#FFFDF5` | High-contrast text inside gold highlight boxes and primary buttons |

---

## 3. Typography

| Role | Font Family | Weight & Style | Tracking & Leading |
| :--- | :--- | :--- | :--- |
| **Display** | `'Archivo Black', 'Arial Black', sans-serif` | `900`, uppercase | `-0.03em` tracking, `0.95` line-height |
| **UI Sans** | `'Inter', system-ui, sans-serif` | `400`, `500`, `600`, `700` | Normal tracking, `1.5` line-height |
| **Monospace** | `'JetBrains Mono', ui-monospace, monospace` | `500`, `600`, `700` | `0.04em` tracking for badges, Room IDs, `<kbd>`, timestamps |

---

## 4. Radii, Borders & Shadows

- **Border Width**: `1px` solid default on all structural cards, sidebars, inputs, and buttons; `1px` dashed `#6B5816` for empty/recent room quick-join slots (matching the reference `SPONSOR SLOTS` dashed frames).
- **Border Radii**:
  - `4px` (`rounded`): `<kbd>` shortcut tags, status pills, system event pills
  - `6px` (`rounded-md`): Buttons, text inputs, chat message bubbles, sidebar nav items
  - `10px` (`rounded-[10px]`): Hero ochre-gold card, protocol feature cards
- **Hard Micro-Shadow (`shadow-brutal`)**:
  - `3px 3px 0px rgba(0, 0, 0, 0.45)` on hero cards, primary gold buttons, and own chat bubbles.
  - Active press state translates `(1px, 1px)` with reduced shadow `2px 2px 0px rgba(0, 0, 0, 0.45)`.

---

## 5. Layout Architecture & Component Specs

### Persistent Shell
- **Left Sidebar (`240px` expanded / `64px` collapsed on `lg+`)**:
  - Top row: Brand mark (2×2 colored rounded tile icon: gold `#EAB308`, blue `#3B82F6`, emerald `#10B981`, coral `#F43F5E`) + `PINGPONG` uppercase wordmark + collapse toggle button.
  - Lobby mode: Quick Room ID search/join box, `Lobby` & `Recent Rooms` nav links, `PROTOCOL SPECS` list with colored square icon badges and right-aligned metric counts (`30s`, `5/s`, `1000`, `UUID`), and full-width ochre-gold `+ Create New Room` footer CTA.
  - Chat Room mode: Live `UserList` (`PARTICIPANTS (N)`) with colored initial avatars, `(YOU)` badge, and live `"typing..."` indicators, plus bottom `Copy Invite Link` (ochre-gold) and `Leave Room` (red-bordered `#322326` / `#C43E3E`) buttons.
- **Top Header Bar (`52px` height)**:
  - Left: Mobile sidebar drawer toggle (`< lg`), uppercase monospace breadcrumb (`LOBBY` or `ROOM / <short-id>`), and keyboard shortcut `<kbd>` hints (`Enter` send, `Ctrl K` copy invite).
  - Right: Quick `Copy Invite Link` & `Leave Room` controls (when in room), live WebSocket status pill (`● CONNECTED` in emerald `#258D6A` or `● RECONNECTING...` in amber `#8F6A10`), and Charcoal/Espresso theme toggle button.

### Lobby View
- **2-Column Desktop Grid (`lg:grid-cols-12`)**:
  - **Left Column (`lg:col-span-7`)**:
    - Eyebrow status line (`● PINGPONG · RAW WEBSOCKETS`) + pill badge (`WS HEARTBEAT 30S`).
    - Giant uppercase display headline: `INSTANT ROOMS.` / `BUILT FOR` + tilted `-1deg` ochre-gold box `PINGPONG.`.
    - Descriptive subtitle in secondary cream/gray text.
    - **Ochre-Gold Hero Action Card (`#907000`)**: Recessed `+` badge, display title `START OR JOIN A ROOM`, Username input, primary dark-ink `Create New Room` button, inline Room ID / Invite URL input + `Join Room` button (auto-extracts `?room=<id>` from pasted links or URL query params), and capability micro-tags (`UUID`, `WS`, `30S PING`, `5/S LIMIT`, `1000 CHARS`).
    - **Bottom 3-Stat Strip**: `30s` Heartbeat, `5/s` Rate Limit, `1000` Max Chars.
  - **Right Column (`lg:col-span-5`)**:
    - `CORE PROTOCOL` 2×2 feature card grid (`RAW WS`, `HEARTBEAT`, `TOKEN BUCKET`, `CRYPTO ROOMS`).
    - `RECENT ROOMS` dashed-border quick-join slot list (up to 4 recently visited rooms persisted in `localStorage`) + promo/room status card.

### Chat Room View
- **Room Header Strip**: Full/truncated Room ID badge, one-click `Copy Invite Link` button with `Copied!` confirmation, mobile `Users (N)` drawer trigger, and `Leave Room` button.
- **Message Feed**: Auto-scrolling container with:
  - **Own Messages**: Right-aligned ochre-gold bubble (`bg-gold/90 border-[#B59018] shadow-brutal`), cream/white text, monospace timestamp.
  - **Peer Messages**: Left-aligned charcoal/surface bubble (`bg-surface border-border-accent`), warm gold sender name header, cream message body, monospace timestamp.
  - **System Notifications**: Centered compact pill (`bg-recessed border-border-subtle`) in uppercase monospace (`ALEX JOINED THE ROOM`).
- **Error Banner**: Dismissible `#322326` alert with `#C43E3E` border and `#F87171` text for rate-limit (`5 msg/s`) or validation errors.
- **Typing Bar & Composer**: Live `"Alex is typing..."` indicator above recessed textarea with `Enter` to send, `Shift+Enter` for newline, `N / 1000` live character counter, and 2-second debounced `TYPING_STATE` events.

### Responsive Breakpoints
- **Desktop (`>= 1024px`)**: Persistent collapsible left sidebar + 2-column Lobby / split Chat Room.
- **Tablet & Mobile (`< 1024px`)**: Single-column stacked Lobby; sidebar converts to a slide-over drawer accessible from both the header menu button and the Chat Room `Users (N)` button.
