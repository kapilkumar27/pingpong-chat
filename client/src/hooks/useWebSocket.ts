import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClientMessage,
  ServerMessage,
  WS_CLOSE_POLICY_VIOLATION,
} from '../../../shared/types';

export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

interface UseWebSocketOptions {
  onMessage: (message: ServerMessage) => void;
  onReconnectOpen?: () => void;
  onKicked?: (reason: string) => void;
}

function resolveWebSocketUrl(): string {
  const wsUrl =
    import.meta.env.VITE_WS_URL ||
    `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.hostname}:8080`;
  return wsUrl;
}

export function useWebSocket({
  onMessage,
  onReconnectOpen,
  onKicked,
}: UseWebSocketOptions) {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const hasConnectedOnceRef = useRef(false);
  const preventReconnectRef = useRef(false);
  const isUnmountedRef = useRef(false);

  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const onReconnectOpenRef = useRef(onReconnectOpen);
  onReconnectOpenRef.current = onReconnectOpen;

  const onKickedRef = useRef(onKicked);
  onKickedRef.current = onKicked;

  const connect = useCallback(() => {
    if (isUnmountedRef.current || preventReconnectRef.current) return;

    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    setStatus(hasConnectedOnceRef.current ? 'reconnecting' : 'connecting');

    const ws = new WebSocket(resolveWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (isUnmountedRef.current) {
        ws.close();
        return;
      }
      const wasReconnect = hasConnectedOnceRef.current;
      hasConnectedOnceRef.current = true;
      reconnectAttemptRef.current = 0;
      setStatus('connected');

      if (wasReconnect) {
        onReconnectOpenRef.current?.();
      }
    };

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as ServerMessage;
        onMessageRef.current(parsed);
      } catch {
        // Ignore non-JSON frames defensively
      }
    };

    ws.onclose = (event: CloseEvent) => {
      if (isUnmountedRef.current) return;
      wsRef.current = null;

      if (event.code === WS_CLOSE_POLICY_VIOLATION) {
        preventReconnectRef.current = true;
        if (reconnectTimerRef.current !== null) {
          window.clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
        setStatus('disconnected');
        onKickedRef.current?.(event.reason || 'Rate limit exceeded');
        return;
      }

      if (preventReconnectRef.current) {
        setStatus('disconnected');
        return;
      }

      setStatus(hasConnectedOnceRef.current ? 'reconnecting' : 'disconnected');

      const delay = Math.min(
        1000 * Math.pow(2, reconnectAttemptRef.current),
        15000
      );
      reconnectAttemptRef.current += 1;

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, delay);
    };

    ws.onerror = () => {
      // onclose handles backoff reconnection cleanly
    };
  }, []);

  useEffect(() => {
    isUnmountedRef.current = false;
    connect();

    return () => {
      isUnmountedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  const send = useCallback((payload: ClientMessage): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  const reconnect = useCallback(() => {
    preventReconnectRef.current = false;
    reconnectAttemptRef.current = 0;
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    connect();
  }, [connect]);

  return { status, send, reconnect };
}
