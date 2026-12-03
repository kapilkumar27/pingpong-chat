import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ServerMessage, User } from '../../shared/types';
import { ChatMessage, ChatRoom } from './components/ChatRoom';
import { CookieBanner } from './components/CookieBanner';
import { HeaderBar, ThemeMode } from './components/HeaderBar';
import { Lobby } from './components/Lobby';
import { MobileMenu } from './components/MobileMenu';
import { ScrollProgress } from './components/ScrollProgress';
import { Sidebar } from './components/Sidebar';
import { useWebSocket } from './hooks/useWebSocket';

const RECENT_ROOMS_KEY = 'pingpong_recent_rooms';
const THEME_STORAGE_KEY = 'pingpong_theme';

function loadRecentRooms(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function getInitialRoomFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('room')?.trim() ?? '';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tabletSidebarOpen, setTabletSidebarOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cookieBannerVisible, setCookieBannerVisible] = useState(false);

  const [username, setUsername] = useState('');
  const [roomIdInput, setRoomIdInput] = useState(getInitialRoomFromUrl);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [recentRooms, setRecentRooms] = useState<string[]>(loadRecentRooms);
  const [error, setError] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [pendingAction, setPendingAction] = useState<
    'creating' | 'joining' | null
  >(null);

  const [siteSearchQuery, setSiteSearchQuery] = useState('');
  const [siteSearchFocusTrigger, setSiteSearchFocusTrigger] = useState(0);
  const [chatSearchFocusTrigger, setChatSearchFocusTrigger] = useState(0);

  const activeSessionRef = useRef<{ roomId: string; username: string } | null>(
    null
  );
  activeSessionRef.current =
    activeRoomId && username.trim()
      ? { roomId: activeRoomId, username: username.trim() }
      : null;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const recordRecentRoom = useCallback((roomId: string) => {
    setRecentRooms((prev) => {
      const next = [roomId, ...prev.filter((id) => id !== roomId)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  const syncUrlRoomParam = useCallback((roomId: string | null) => {
    const url = new URL(window.location.href);
    if (roomId) {
      url.searchParams.set('room', roomId);
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState({}, '', url.toString());
  }, []);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case 'ROOM_JOINED': {
          setPendingAction(null);
          setError(null);
          setActiveRoomId(msg.roomId);
          setUsers(msg.users);
          setTypingUsers([]);
          setMessages([
            {
              id: `welcome-${msg.roomId}`,
              sender: 'System',
              content: `Joined room ${msg.roomId}`,
              timestamp: Date.now(),
              isSystem: true,
            },
          ]);
          recordRecentRoom(msg.roomId);
          syncUrlRoomParam(msg.roomId);
          break;
        }
        case 'USER_LIST_UPDATE': {
          setUsers(msg.users);
          const activeNames = new Set(msg.users.map((u) => u.username));
          setTypingUsers((prev) => prev.filter((name) => activeNames.has(name)));
          break;
        }
        case 'NEW_MESSAGE': {
          setMessages((prev) => [
            ...prev,
            {
              id: msg.id,
              sender: msg.sender,
              content: msg.content,
              timestamp: msg.timestamp,
              isSystem: msg.isSystem,
            },
          ]);
          break;
        }
        case 'USER_TYPING': {
          setTypingUsers((prev) => {
            if (msg.isTyping) {
              return prev.includes(msg.username)
                ? prev
                : [...prev, msg.username];
            }
            return prev.filter((name) => name !== msg.username);
          });
          break;
        }
        case 'ERROR': {
          setPendingAction(null);
          setError(msg.message);
          break;
        }
      }
    },
    [recordRecentRoom, syncUrlRoomParam]
  );

  const sendRef = useRef<(payload: Parameters<typeof send>[0]) => boolean>();

  const handleReconnectOpen = useCallback(() => {
    const session = activeSessionRef.current;
    if (session) {
      sendRef.current?.({
        type: 'JOIN_ROOM',
        roomId: session.roomId,
        username: session.username,
      });
    }
  }, []);

  const handleKicked = useCallback(
    (reason: string) => {
      setPendingAction(null);
      setActiveRoomId(null);
      setUsers([]);
      setMessages([]);
      setTypingUsers([]);
      setTabletSidebarOpen(false);
      setMobileMenuOpen(false);
      syncUrlRoomParam(null);
      setError(
        reason
          ? `Disconnected for spamming (${reason}).`
          : 'Disconnected for spamming.'
      );
    },
    [syncUrlRoomParam]
  );

  const {
    status: connectionStatus,
    send,
    reconnect,
  } = useWebSocket({
    onMessage: handleServerMessage,
    onReconnectOpen: handleReconnectOpen,
    onKicked: handleKicked,
  });
  sendRef.current = send;

  useEffect(() => {
    if (connectionStatus !== 'connected') {
      setPendingAction(null);
    }
  }, [connectionStatus]);

  const handleCreateRoom = useCallback(() => {
    const cleanName = username.trim();
    if (!cleanName) {
      setError('Please enter a display name before creating a room.');
      setFocusTrigger((n) => n + 1);
      return;
    }
    setError(null);
    setPendingAction('creating');
    if (!send({ type: 'CREATE_ROOM', username: cleanName })) {
      setPendingAction(null);
      setError('WebSocket is reconnecting. Please wait a moment.');
    }
  }, [username, send]);

  const handleJoinRoom = useCallback(
    (overrideRoomId?: string) => {
      const cleanName = username.trim();
      const targetRoomId = (overrideRoomId ?? roomIdInput).trim();
      if (!cleanName) {
        setError('Please enter a display name before joining a room.');
        setFocusTrigger((n) => n + 1);
        return;
      }
      if (!targetRoomId) {
        setError('Please enter or paste a Room ID to join.');
        return;
      }
      setError(null);
      setPendingAction('joining');
      if (
        !send({
          type: 'JOIN_ROOM',
          roomId: targetRoomId,
          username: cleanName,
        })
      ) {
        setPendingAction(null);
        setError('WebSocket is reconnecting. Please wait a moment.');
      }
    },
    [username, roomIdInput, send]
  );

  const handleSendMessage = useCallback(
    (content: string) => {
      setError(null);
      send({ type: 'SEND_MESSAGE', content });
    },
    [send]
  );

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      send({ type: 'TYPING_STATE', isTyping });
    },
    [send]
  );

  const handleLeaveRoom = useCallback(() => {
    send({ type: 'LEAVE_ROOM' });
    setPendingAction(null);
    setActiveRoomId(null);
    setUsers([]);
    setMessages([]);
    setTypingUsers([]);
    setError(null);
    syncUrlRoomParam(null);
  }, [send, syncUrlRoomParam]);

  const inviteUrl = useMemo(() => {
    if (!activeRoomId) return '';
    const url = new URL(window.location.href);
    url.searchParams.set('room', activeRoomId);
    return url.toString();
  }, [activeRoomId]);

  const handleNavigateSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (activeRoomId) {
          setChatSearchFocusTrigger((n) => n + 1);
        } else {
          setSiteSearchFocusTrigger((n) => n + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRoomId]);

  return (
    <div
      className={
        activeRoomId
          ? 'h-screen flex bg-canvas text-cream overflow-hidden print-expand'
          : 'min-h-screen flex bg-canvas text-cream'
      }
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-md focus:bg-gold focus:text-gold-ink focus:font-mono focus:text-xs focus:font-bold focus:border-2 focus:border-ink-border focus:shadow-brutal"
      >
        Skip to main content
      </a>

      <ScrollProgress visible={!activeRoomId} />

      <Sidebar
        collapsed={sidebarCollapsed}
        tabletOpen={tabletSidebarOpen}
        roomId={activeRoomId}
        inviteUrl={inviteUrl}
        currentUsername={username.trim()}
        users={users}
        typingUsers={typingUsers}
        recentRooms={recentRooms}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseTablet={() => setTabletSidebarOpen(false)}
        onQuickJoinRoom={(id) => {
          setRoomIdInput(id);
          if (username.trim()) {
            handleJoinRoom(id);
          } else {
            setFocusTrigger((n) => n + 1);
          }
        }}
        onTriggerCreateFocus={() => setFocusTrigger((n) => n + 1)}
        onCopyError={setError}
        onLeaveRoom={handleLeaveRoom}
      />

      <MobileMenu
        open={mobileMenuOpen}
        roomId={activeRoomId}
        inviteUrl={inviteUrl}
        currentUsername={username.trim()}
        users={users}
        typingUsers={typingUsers}
        theme={theme}
        siteSearchQuery={siteSearchQuery}
        onClose={() => setMobileMenuOpen(false)}
        onToggleTheme={toggleTheme}
        onSiteSearchChange={setSiteSearchQuery}
        onNavigateSection={handleNavigateSection}
        onTriggerCreateFocus={() => setFocusTrigger((n) => n + 1)}
        onCopyError={setError}
        onLeaveRoom={handleLeaveRoom}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 print-expand">
        <HeaderBar
          roomId={activeRoomId}
          inviteUrl={inviteUrl}
          userCount={users.length}
          connectionStatus={connectionStatus}
          theme={theme}
          siteSearchQuery={siteSearchQuery}
          siteSearchFocusTrigger={siteSearchFocusTrigger}
          onSiteSearchChange={setSiteSearchQuery}
          onNavigateSection={handleNavigateSection}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenTabletSidebar={() => setTabletSidebarOpen(true)}
          onCopyError={setError}
          onLeaveRoom={handleLeaveRoom}
        />

        {activeRoomId ? (
          <ChatRoom
            roomId={activeRoomId}
            inviteUrl={inviteUrl}
            username={username.trim()}
            users={users}
            messages={messages}
            typingUsers={typingUsers}
            connectionStatus={connectionStatus}
            error={error}
            searchFocusTrigger={chatSearchFocusTrigger}
            onSendMessage={handleSendMessage}
            onTypingChange={handleTypingChange}
            onCopyError={setError}
            onLeaveRoom={handleLeaveRoom}
            onOpenParticipants={() => setMobileMenuOpen(true)}
            onDismissError={() => setError(null)}
          />
        ) : (
          <Lobby
            username={username}
            roomIdInput={roomIdInput}
            recentRooms={recentRooms}
            connectionStatus={connectionStatus}
            pendingAction={pendingAction}
            error={error}
            focusTrigger={focusTrigger}
            siteSearchQuery={siteSearchQuery}
            cookieBannerVisible={cookieBannerVisible}
            onUsernameChange={setUsername}
            onRoomIdInputChange={setRoomIdInput}
            onSiteSearchChange={setSiteSearchQuery}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onReconnect={reconnect}
            onDismissError={() => setError(null)}
          />
        )}
      </div>

      <CookieBanner onVisibilityChange={setCookieBannerVisible} />
    </div>
  );
}
