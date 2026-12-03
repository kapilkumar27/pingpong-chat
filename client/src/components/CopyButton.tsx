import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export type CopyButtonVariant = 'primary' | 'secondary' | 'ghost' | 'compact';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  variant?: CopyButtonVariant;
  className?: string;
  title?: string;
  onCopyError?: (message: string) => void;
}

const VARIANT_CLASSES: Record<CopyButtonVariant, string> = {
  primary:
    'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-gold-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  secondary:
    'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface hover:bg-recessed border-2 border-ink-border shadow-brutal-sm text-xs font-bold text-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  ghost:
    'inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded border border-ink-border/40 bg-surface/80 hover:bg-surface text-[10px] font-mono font-bold text-cream',
  compact:
    'inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded bg-surface hover:bg-gold hover:text-gold-ink border-2 border-ink-border font-mono text-[10px] font-bold text-cream',
};

function fallbackCopyText(value: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label,
  copiedLabel = 'Copied!',
  ariaLabel,
  variant = 'secondary',
  className = '',
  title,
  onCopyError,
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    let success = false;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        success = true;
      } else {
        success = fallbackCopyText(text);
      }
    } catch {
      success = fallbackCopyText(text);
    }

    if (!success) {
      onCopyError?.(
        'Unable to copy automatically. Copy the text manually from your screen.'
      );
      return;
    }

    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const displayText = copied ? copiedLabel : label;
  const computedTitle = copied
    ? copiedLabel
    : title ?? ariaLabel ?? label ?? 'Copy to clipboard';

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      aria-label={ariaLabel ?? label ?? 'Copy to clipboard'}
      title={computedTitle}
      className={`${VARIANT_CLASSES[variant]} transition-all ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Copy className="w-3.5 h-3.5 shrink-0" />
      )}
      {displayText && <span>{displayText}</span>}
    </button>
  );
};
