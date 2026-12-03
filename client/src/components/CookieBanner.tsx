import React, { useEffect, useState } from 'react';
import { Cookie, X } from 'lucide-react';

const CONSENT_STORAGE_KEY = 'pingpong_storage_consent';

interface CookieBannerProps {
  onVisibilityChange?: (visible: boolean) => void;
}

function hasStoredConsent(): boolean {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    return val === 'accepted' || val === 'dismissed';
  } catch {
    return false;
  }
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  onVisibilityChange,
}) => {
  const [visible, setVisible] = useState<boolean>(() => !hasStoredConsent());

  useEffect(() => {
    onVisibilityChange?.(visible);
  }, [visible, onVisibilityChange]);

  if (!visible) return null;

  const handleChoice = (choice: 'accepted' | 'dismissed') => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label="Browser storage notice"
      className="fixed bottom-4 left-4 right-4 sm:right-auto lg:left-[268px] sm:max-w-md z-40 rounded-lg bg-surface border-2 border-ink-border p-4 shadow-brutal print-hide"
    >
      <div className="flex items-start gap-3">
        <span className="w-8 h-8 rounded-md bg-gold border-2 border-ink-border flex items-center justify-center text-gold-ink shrink-0 mt-0.5">
          <Cookie className="w-4 h-4" />
        </span>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-cream">
                Essential Storage Only
              </h3>
              <p className="mt-1 text-xs text-secondary leading-relaxed">
                PingPong uses{' '}
                <code className="font-mono text-[11px] font-bold text-cream">
                  localStorage
                </code>{' '}
                solely for theme preferences, recent rooms, and session state.
                No tracking cookies.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleChoice('dismissed')}
              aria-label="Close storage notice"
              className="p-1 rounded border-2 border-transparent hover:border-ink-border text-muted hover:text-cream transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleChoice('accepted')}
              className="px-3 py-1.5 rounded-md bg-gold hover:bg-gold-hover border-2 border-ink-border text-xs font-bold text-gold-ink shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => handleChoice('dismissed')}
              className="px-3 py-1.5 rounded-md bg-surface hover:bg-recessed border-2 border-ink-border text-xs font-bold text-cream shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
