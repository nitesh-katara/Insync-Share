import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, Copy, Link2, Clock, ArrowRight } from 'lucide-react';
import { TopBar } from '../../components/TopBar';
import { StatusState, ViewerSkeleton } from '../../components/StatusState';
import { useToast } from '../../components/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getTextShare } from './textShareService';
import { buildShareUrl } from '../../utils/shareId';
import { copyToClipboard } from '../../utils/format';
import { formatTimeRemaining } from '../../utils/expiration';

export default function TextViewerPage() {
  const { shareId } = useParams();
  useDocumentTitle('Shared Text');
  const { toast } = useToast();

  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', data: null, error: null });

    getTextShare(shareId)
      .then((res) => {
        if (!active) return;
        if (res.status === 'ok') {
          setState({ status: 'ok', data: res.data, error: null });
        } else {
          setState({ status: res.status, data: null, error: null });
        }
      })
      .catch((err) => {
        if (!active) return;
        setState({ status: 'error', data: null, error: err?.message || 'Unable to load text.' });
      });

    return () => {
      active = false;
    };
  }, [shareId]);

  const handleCopyText = async () => {
    if (!state.data?.content) return;
    const ok = await copyToClipboard(state.data.content);
    if (ok) {
      setCopiedText(true);
      toast('Text copied', 'success');
      setTimeout(() => setCopiedText(false), 1800);
    } else {
      toast('Could not copy text.', 'error');
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(buildShareUrl('text', shareId));
    if (ok) {
      setCopiedLink(true);
      toast('Link copied', 'success');
      setTimeout(() => setCopiedLink(false), 1800);
    } else {
      toast('Could not copy link.', 'error');
    }
  };

  const topActions = (
    <>
      {state.status === 'ok' && (
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            aria-label="Copy link"
            className="inline-flex items-center justify-center gap-1.5 w-[98px] h-[30px] rounded-lg bg-surface-elevated border border-border hover:border-border-strong text-xs font-medium text-ink-secondary hover:text-ink whitespace-nowrap transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-accent shrink-0" /> : <Link2 className="w-3.5 h-3.5 shrink-0" />}
            <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center justify-center gap-1.5 w-[80px] h-[30px] rounded-lg bg-surface-elevated border border-border-strong hover:border-accent/60 text-xs font-medium text-ink whitespace-nowrap transition-colors"
          >
            {copiedText ? <Check className="w-3.5 h-3.5 text-accent shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
            <span>{copiedText ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      )}
      <Link
        to="/text"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white transition-colors leading-none whitespace-nowrap"
      >
        <span>Start sharing</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </>
  );

  return (
    <div className="h-full min-h-0 w-full flex flex-col overflow-hidden page-bottom-pad">
      <TopBar className="shrink-0" right={topActions} />

      {state.status === 'loading' && (
        <main className="flex-1 min-h-0 overflow-hidden flex items-start pt-8">
          <ViewerSkeleton lines={6} />
        </main>
      )}

      {state.status === 'expired' && (
        <StatusState
          variant="expired"
          title="This text share has expired"
          message="Temporary text shares are only accessible during their active expiration window."
          actionTo="/text"
          actionLabel="Start sharing"
        />
      )}

      {state.status === 'not_found' && (
        <StatusState
          variant="not_found"
          title="Text not found"
          message="We could not find a shared note with that link. Double-check the URL and try again."
          actionTo="/text"
          actionLabel="Start sharing"
        />
      )}

      {state.status === 'error' && (
        <StatusState
          variant="error"
          message={state.error}
          actionTo="/"
          actionLabel="Back home"
        />
      )}

      {state.status === 'ok' && state.data && (
        <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-5 sm:pt-8 pb-3 flex flex-col overflow-hidden animate-fade-up">
          {/* Dedicated scrollable text region — TopBar, meta, and dock remain fixed */}
          <div className="flex-1 min-h-0 pr-2 scroll-pane">
            <pre className="whitespace-pre-wrap break-words font-sans text-[16px] sm:text-[17px] leading-[1.7] text-ink m-0 pb-4">
              {state.data.content}
            </pre>
          </div>

          {/* Pinned footer meta + mobile copy actions */}
          <div className="shrink-0 mt-3 pt-3 border-t border-border-subtle/60 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted font-mono min-w-0">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                {state.data.id}
              </span>
              {state.data.expiresAt && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatTimeRemaining(state.data.expiresAt)}
                </span>
              )}
              <span className="hidden sm:inline">{state.data.content.length.toLocaleString()} chars</span>
            </div>

            <div className="flex sm:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="Copy link"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-elevated border border-border text-ink-secondary active:scale-95 transition-transform"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-accent" /> : <Link2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleCopyText}
                aria-label="Copy text"
                className="inline-flex items-center justify-center gap-1.5 w-[80px] h-8 rounded-lg bg-surface-elevated border border-border-strong text-xs font-medium text-ink whitespace-nowrap active:scale-95 transition-transform"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-accent shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                <span>{copiedText ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
