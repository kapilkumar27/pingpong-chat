import React from 'react';

interface BrandLogoProps {
  collapsed?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ collapsed = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="grid grid-cols-2 gap-[2px] p-[3px] rounded-md bg-surface border-2 border-ink-border shadow-brutal-sm shrink-0"
        aria-hidden="true"
      >
        <span className="w-2 h-2 rounded-[2px] bg-[#F6D345]" />
        <span className="w-2 h-2 rounded-[2px] bg-[#3B82F6]" />
        <span className="w-2 h-2 rounded-[2px] bg-[#4ADE80]" />
        <span className="w-2 h-2 rounded-[2px] bg-[#F43F5E]" />
      </div>
      {!collapsed && (
        <span className="font-display text-sm tracking-tight text-cream uppercase">
          PINGPONG
        </span>
      )}
    </div>
  );
};
