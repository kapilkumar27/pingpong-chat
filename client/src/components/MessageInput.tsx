import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { MAX_MESSAGE_LENGTH } from '../../../shared/types';

interface MessageInputProps {
  disabled: boolean;
  onSendMessage: (content: string) => void;
  onTypingChange: (isTyping: boolean) => void;
}

const TYPING_INACTIVITY_MS = 2000;

export const MessageInput: React.FC<MessageInputProps> = ({
  disabled,
  onSendMessage,
  onTypingChange,
}) => {
  const [value, setValue] = useState('');
  const isTypingRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);

  const clearTypingTimeout = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const stopTyping = () => {
    clearTypingTimeout();
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange(false);
    }
  };

  useEffect(() => {
    return () => {
      clearTypingTimeout();
      if (isTypingRef.current) {
        onTypingChange(false);
      }
    };
  }, [onTypingChange]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    setValue(next);

    if (disabled) return;

    if (next.trim().length === 0) {
      stopTyping();
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTypingChange(true);
    }

    clearTypingTimeout();
    timeoutRef.current = window.setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingChange(false);
      }
    }, TYPING_INACTIVITY_MS);
  };

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;

    onSendMessage(trimmed);
    setValue('');
    stopTyping();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const overLimit = value.trim().length > MAX_MESSAGE_LENGTH;

  return (
    <div className="bg-sidebar border-t-2 border-ink-border px-3 sm:px-5 py-2.5 print-hide">
      <div className="flex items-end gap-2 bg-surface border-2 border-ink-border shadow-brutal-sm rounded-lg p-1.5">
        <textarea
          rows={1}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={
            disabled
              ? 'Reconnecting to PingPong server...'
              : 'Type a message... (Enter to send, Shift+Enter for newline)'
          }
          aria-label="Chat message input"
          className="flex-1 bg-transparent text-sm font-medium text-cream placeholder:text-muted resize-none focus:outline-none py-1.5 px-2 max-h-32 overflow-y-auto"
        />

        <div className="flex items-center gap-2 shrink-0 pb-0.5">
          <span
            className={`font-mono text-[11px] font-bold tabular-nums ${
              overLimit
                ? 'text-danger-text'
                : value.length > MAX_MESSAGE_LENGTH * 0.85
                  ? 'text-gold-soft'
                  : 'text-muted'
            }`}
          >
            {value.length}/{MAX_MESSAGE_LENGTH}
          </span>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={disabled || value.trim().length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-gold hover:bg-gold-hover disabled:opacity-45 disabled:cursor-not-allowed border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
};
