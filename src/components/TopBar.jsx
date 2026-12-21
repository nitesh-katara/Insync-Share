import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';

/**
 * Minimal app-like top bar synced to the exact same max-w-5xl grid as HomePage.
 * Keeps Insync Share logo and right-side actions in the exact same pixel spot on every route.
 */
export function TopBar({ right = null, className = '' }) {
  return (
    <header
      className={`w-full max-w-5xl mx-auto px-5 sm:px-8 pt-5 pb-2 min-h-[64px] flex items-center justify-between gap-3 sm:gap-4 ${className}`}
    >
      <Link
        to="/"
        className="inline-flex items-center rounded-lg py-1 pr-2 transition-opacity hover:opacity-85 shrink-0"
        aria-label="Insync Share Home"
      >
        <Logo size="md" />
      </Link>
      {right && <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">{right}</div>}
    </header>
  );
}
