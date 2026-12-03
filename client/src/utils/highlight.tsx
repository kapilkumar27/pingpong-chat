import React from 'react';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function highlightMatch(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, 'gi');
  const parts = text.split(regex);
  if (parts.length === 1) return text;

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={`${idx}-${part}`}
        className="bg-gold-bright text-gold-ink rounded px-0.5 font-semibold"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={`${idx}-${part}`}>{part}</React.Fragment>
    )
  );
}
