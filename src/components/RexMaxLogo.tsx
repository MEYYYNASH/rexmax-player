import React from 'react';

interface RexMaxLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const RexMaxLogo: React.FC<RexMaxLogoProps> = ({size = 'md', showWordmark = true}) => {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-14 w-14' : 'h-8 w-8';
  const textClass =
    size === 'sm'
      ? 'text-base font-bold tracking-tight'
      : size === 'lg'
        ? 'text-3xl font-extrabold tracking-tight'
        : 'text-lg font-bold tracking-tight';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg className={`${iconDim} shrink-0`} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#121927" stroke="rgba(54, 214, 197, 0.32)" strokeWidth="1.5" />
        <path
          d="M18 20L26 15.5L32 21.5L38 15.5L46 20L43 26.5H21L18 20Z"
          fill="#36D6C5"
          fillOpacity="0.22"
          stroke="#36D6C5"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M23 30C23 27.9 25.3 26.6 27.1 27.7L44.2 37.6C46 38.6 46 41.2 44.2 42.2L27.1 52.1C25.3 53.2 23 51.9 23 49.8V30Z"
          fill="#36D6C5"
        />
        <path d="M27.5 34.4L37.5 39.9L27.5 45.4V34.4Z" fill="#080B12" />
      </svg>
      {showWordmark && (
        <span className={`font-display ${textClass}`} style={{color: 'var(--rm-text)'}}>
          REX <span style={{color: 'var(--rm-accent)'}}>MAX</span>
        </span>
      )}
    </span>
  );
};
