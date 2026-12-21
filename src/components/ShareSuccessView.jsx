import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Share2, ArrowUpRight, Clock, X, Link2 } from 'lucide-react';
import { buildShareUrl } from '../utils/shareId';
import { formatExpirationDate } from '../utils/expiration';
import { canNativeShare, copyToClipboard } from '../utils/format';
import { useToast } from './ToastContext';

const COPY_MAP = {
  text: {
    heading: 'Your text is ready to share.',
    subtitle: 'Anyone with this code or link can read it.',
    prefix: 't',
  },
  file: {
    heading: 'Your file is ready to share.',
    subtitle: 'Anyone with this code or link can download it.',
    prefix: 'f',
  },
  poll: {
    heading: 'Your poll is live.',
    subtitle: 'Share the code or link and watch votes land live.',
    prefix: 'p',
  },
};

export function ShareSuccessView({
  type,
  shareId,
  expiresAt,
  meta = null,
  onShareAnother,
}) {
  const { toast } = useToast();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const info = COPY_MAP[type] || COPY_MAP.text;
  const fullUrl = buildShareUrl(type, shareId);
  const relativePath = `/${info.prefix}/${shareId}`;
  const expiresLabel = formatExpirationDate(expiresAt);

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(shareId);
    if (ok) {
      setCopiedCode(true);
      toast('Code copied', 'success');
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      toast('Could not copy automatically. Select the code manually.', 'error');
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(fullUrl);
    if (ok) {
      setCopiedLink(true);
      toast('Link copied', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      toast('Could not copy link automatically.', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare()) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'Insync Share',
        url: fullUrl,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        await handleCopyLink();
      }
    }
  };

  return (
    <div className="h-full min-h-0 w-full flex flex-col overflow-hidden page-bottom-pad animate-fade-in">
      {/* Dedicated pinned top bar — close button NEVER collides with content */}
      <header className="shrink-0 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-4 pb-1 flex items-center justify-end">
        <button
          type="button"
          onClick={onShareAnother}
          aria-label="Close and share something else"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Safe-centered scrollable area — never clips top tick when shorter viewports scroll */}
      <div className="flex-1 min-h-0 flex flex-col px-5 sm:px-8 pb-3 scroll-pane">
        <div className="w-full max-w-3xl m-auto py-2 grid grid-cols-1 md:grid-cols-[1.2fr_0.8fr] gap-6 md:gap-12 items-center">
          {/* Left: Status, Clean Share Code (no duplicate icon button), Fixed-Width Actions */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            {/* Animated Success Emblem */}
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center mb-3.5 sm:mb-5 shrink-0">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-accent/25 animate-pulse-ring"
              />
              <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-accent flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none">
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="40"
                    strokeDashoffset="40"
                    className="animate-check-draw"
                  />
                </svg>
              </div>
            </div>

            <h1 className="font-display text-[22px] sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              {info.heading}
            </h1>
            <p className="mt-1.5 text-[13px] sm:text-sm text-ink-secondary max-w-sm">
              {info.subtitle}
            </p>

            {/* Optional extra meta (e.g. file name & size) */}
            {meta && <div className="mt-3.5 w-full max-w-sm">{meta}</div>}

            {/* Clean share code ONLY (no duplicate small copy icon button next to it) */}
            <div className="mt-4 sm:mt-5 flex flex-col items-center md:items-start gap-1">
              <button
                type="button"
                onClick={handleCopyCode}
                title="Click to copy code"
                className="font-mono text-2xl sm:text-3xl font-medium tracking-[0.1em] text-ink hover:text-white/90 transition-opacity select-all"
              >
                {shareId}
              </button>

              <div className="flex items-center gap-2.5 text-[11px] sm:text-xs text-ink-muted">
                <span>Tap code to copy</span>
                <span className="text-border-strong">·</span>
                <Link
                  to={relativePath}
                  className="inline-flex items-center gap-0.5 text-ink-secondary hover:text-accent transition-colors"
                >
                  Open
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Fixed-width compact buttons — ZERO size jump when toggling Copy <-> Copied */}
            <div className="mt-4 sm:mt-5 flex items-center justify-center md:justify-start gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-1.5 w-[112px] h-8 rounded-lg bg-accent hover:bg-accent-hover text-white font-medium text-[12.5px] leading-none whitespace-nowrap transition-colors active:scale-[0.98]"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                <span>{copiedCode ? 'Copied' : 'Copy code'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 w-[112px] h-8 rounded-lg bg-surface-elevated border border-border-strong hover:border-ink-muted text-ink font-medium text-[12.5px] leading-none whitespace-nowrap transition-colors active:scale-[0.98]"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-accent shrink-0" /> : <Link2 className="w-3.5 h-3.5 shrink-0" />}
                <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
              </button>

              {canNativeShare() && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  aria-label="Share link"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-elevated border border-border-strong hover:border-ink-muted text-ink transition-colors active:scale-[0.98] shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onShareAnother}
              className="mt-4 text-xs font-medium text-ink-secondary hover:text-ink underline-offset-4 hover:underline transition-colors"
            >
              Share something else
            </button>
          </div>

          {/* Right: Scannable QR Code + Expiration */}
          <div className="flex flex-col items-center gap-3 md:border-l md:border-border-subtle md:pl-12">
            <div className="p-3 sm:p-4 rounded-2xl bg-[#F5F5F5]">
              <QRCodeSVG
                value={fullUrl}
                size={136}
                level="M"
                bgColor="#F5F5F5"
                fgColor="#000000"
                marginSize={0}
                className="sm:w-[164px] sm:h-[164px]"
              />
            </div>
            <p className="text-[11px] sm:text-xs text-ink-secondary text-center">
              Scan to open on another device
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-[11px] text-ink-secondary">
              <Clock className="w-3 h-3 text-ink-muted" />
              <span>Expires {expiresLabel}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
