import React from 'react';

export function LogoMark({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16 4a12 12 0 1 1-10.39 6"
        stroke="#2563EB"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="4.2" fill="#3B82F6" />
    </svg>
  );
}

export function Logo({ size = 'md', showWordmark = true, className = '' }) {
  const iconClass = size === 'sm' ? 'w-[18px] h-[18px]' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';
  const textClass =
    size === 'sm'
      ? 'text-[15px]'
      : size === 'lg'
        ? 'text-[22px]'
        : 'text-[16px]';

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <LogoMark className={iconClass} />
      {showWordmark && (
        <span className={`font-display font-semibold tracking-tight text-ink leading-none ${textClass}`}>
          insync<span className="text-ink-muted font-medium"> share</span>
        </span>
      )}
    </span>
  );
}
