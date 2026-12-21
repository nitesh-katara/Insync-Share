import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, FileQuestion, AlertTriangle, ArrowLeft } from 'lucide-react';

export function StatusState({ variant = 'not_found', title, message, actionTo = '/', actionLabel = 'Go home' }) {
  const configs = {
    expired: {
      icon: Clock,
      defaultTitle: 'This share has expired',
      defaultMessage: 'Temporary links are automatically hidden once their expiration window passes.',
    },
    not_found: {
      icon: FileQuestion,
      defaultTitle: 'Share not found',
      defaultMessage: 'This link may be incorrect, removed, or no longer available.',
    },
    error: {
      icon: AlertTriangle,
      defaultTitle: 'Unable to load share',
      defaultMessage: 'Something went wrong while fetching this item. Please check your connection and try again.',
    },
  };

  const cfg = configs[variant] || configs.not_found;
  const Icon = cfg.icon;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-up">
      <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center mb-5">
        <Icon className="w-5 h-5 text-ink-secondary" />
      </div>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
        {title || cfg.defaultTitle}
      </h1>
      <p className="mt-2.5 text-sm text-ink-secondary max-w-sm leading-relaxed">
        {message || cfg.defaultMessage}
      </p>
      <Link
        to={actionTo}
        className="mt-6 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-surface-elevated border border-border-strong hover:border-accent/60 text-xs sm:text-[13px] font-medium text-ink transition-all"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {actionLabel}
      </Link>
    </div>
  );
}

export function ViewerSkeleton({ lines = 5 }) {
  return (
    <div className="w-full max-w-2xl mx-auto px-5 py-10 space-y-4 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-7 w-2/3 rounded-lg bg-surface-elevated" />
      <div className="h-4 w-1/3 rounded-md bg-surface-elevated/70" />
      <div className="pt-4 space-y-3">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-4 rounded-md bg-surface-elevated/80"
            style={{ width: `${Math.max(45, 96 - idx * 10)}%` }}
          />
        ))}
      </div>
    </div>
  );
}
