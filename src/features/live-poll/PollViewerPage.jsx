import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, Link2, Share2, Clock, ArrowRight, Loader2, Info } from 'lucide-react';
import { TopBar } from '../../components/TopBar';
import { StatusState, ViewerSkeleton } from '../../components/StatusState';
import { useToast } from '../../components/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { subscribeToPoll, castPollVote, getLocalVote } from './pollService';
import { buildShareUrl } from '../../utils/shareId';
import { canNativeShare, copyToClipboard } from '../../utils/format';
import { formatTimeRemaining } from '../../utils/expiration';

export default function PollViewerPage() {
  const { pollId } = useParams();
  useDocumentTitle('Live Poll');
  const { toast } = useToast();

  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [selectedOption, setSelectedOption] = useState(null);
  const [votedOption, setVotedOption] = useState(() => getLocalVote(pollId));
  const [submitting, setSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setVotedOption(getLocalVote(pollId));
    setSelectedOption(null);
  }, [pollId]);

  useEffect(() => {
    setState({ status: 'loading', data: null, error: null });

    const unsubscribe = subscribeToPoll(pollId, {
      onData: (res) => {
        if (res.status === 'not_found') {
          setState({ status: 'not_found', data: null, error: null });
        } else {
          setState({ status: res.status, data: res.data, error: null });
        }
      },
      onError: (err) => {
        setState({
          status: 'error',
          data: null,
          error: err?.message || 'Unable to connect to live poll.',
        });
      },
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [pollId]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(buildShareUrl('poll', pollId));
    if (ok) {
      setCopiedLink(true);
      toast('Poll link copied', 'success');
      setTimeout(() => setCopiedLink(false), 1800);
    } else {
      toast('Could not copy link.', 'error');
    }
  };

  const handleShare = async () => {
    const url = buildShareUrl('poll', pollId);
    if (!canNativeShare()) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: state.data?.question || 'Insync Share Poll',
        url,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        await handleCopyLink();
      }
    }
  };

  const handleVote = async () => {
    if (!selectedOption || submitting || votedOption || state.status !== 'ok') return;

    setSubmitting(true);
    try {
      await castPollVote(pollId, selectedOption);
      setVotedOption(selectedOption);
      toast('Vote recorded', 'success');
    } catch (err) {
      toast(err?.message || 'Could not record your vote.', 'error', 4500);
    } finally {
      setSubmitting(false);
    }
  };

  const poll = state.data;
  const isClosed = state.status === 'expired';
  const showResults = Boolean(votedOption) || isClosed;

  const topActions = (
    <>
      {(state.status === 'ok' || isClosed) && (
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            aria-label="Copy poll link"
            className="inline-flex items-center justify-center gap-1.5 w-[98px] h-[30px] rounded-lg bg-surface-elevated border border-border hover:border-border-strong text-xs font-medium text-ink-secondary hover:text-ink whitespace-nowrap transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-accent shrink-0" /> : <Link2 className="w-3.5 h-3.5 shrink-0" />}
            <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
          </button>
          {canNativeShare() && (
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share poll"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-elevated border border-border hover:border-border-strong text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          )}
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
          <ViewerSkeleton lines={4} />
        </main>
      )}

      {state.status === 'not_found' && (
        <StatusState
          variant="not_found"
          title="Poll not found"
          message="We could not find a poll with that link. Double-check the URL and try again."
          actionTo="/poll"
          actionLabel="Create a poll"
        />
      )}

      {state.status === 'error' && (
        <StatusState variant="error" message={state.error} actionTo="/" actionLabel="Back home" />
      )}

      {(state.status === 'ok' || isClosed) && poll && (
        <main className="flex-1 min-h-0 w-full max-w-2xl mx-auto px-7 sm:px-8 pt-6 sm:pt-10 pb-3 flex flex-col overflow-hidden animate-fade-up">
          <div className="shrink-0">
            {/* Status & Meta */}
            <div className="mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[11px] font-mono text-ink-muted uppercase tracking-[0.14em]">
              {isClosed ? (
                <span className="text-ink-secondary">Closed</span>
              ) : (
                <span className="inline-flex items-center gap-2 text-ink-secondary">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent" />
                  </span>
                  Live ballot
                </span>
              )}
              <span>
                {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
              </span>
              {!isClosed && poll.expiresAt && (
                <span className="inline-flex items-center gap-1 normal-case tracking-normal">
                  <Clock className="w-3 h-3" />
                  {formatTimeRemaining(poll.expiresAt)}
                </span>
              )}
            </div>

            {/* Typographic Headline Question */}
            <h1 className="font-display text-[26px] sm:text-[34px] font-semibold tracking-[-0.025em] text-ink leading-[1.18]">
              {poll.question}
            </h1>
          </div>

          {/* Dedicated scrollable options/results pane */}
          <div className="flex-1 min-h-0 mt-6 pr-1.5 space-y-2.5 scroll-pane">
            {poll.options.map((opt, index) => {
              const numLabel = String(index + 1).padStart(2, '0');
              const pct =
                poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
              const isSelected = selectedOption === opt.id;
              const isUserVote = votedOption === opt.id;

              if (showResults) {
                return (
                  <div
                    key={opt.id}
                    className={`relative overflow-hidden rounded-xl border px-4 py-3.5 transition-colors duration-300 ${
                      isUserVote
                        ? 'border-accent/50 bg-surface'
                        : 'border-border-subtle bg-surface/75'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isUserVote ? 'bg-accent/22' : 'bg-surface-hover/90'
                      }`}
                      style={{ width: `${pct}%` }}
                    />

                    <div className="relative flex items-center justify-between gap-3">
                      <span className="text-[14px] sm:text-[15px] text-ink font-medium inline-flex items-center gap-3 min-w-0">
                        <span
                          className={`font-mono text-[11px] w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                            isUserVote
                              ? 'bg-accent text-white'
                              : 'bg-surface-elevated/90 text-ink-muted'
                          }`}
                        >
                          {isUserVote ? <Check className="w-3.5 h-3.5" strokeWidth={2.6} /> : numLabel}
                        </span>
                        <span className="break-words">{opt.text}</span>
                      </span>
                      <span className="font-mono text-xs sm:text-[13px] shrink-0 flex items-center gap-2.5">
                        <span className="text-ink-muted">{opt.votes}</span>
                        <span className={isUserVote ? 'text-accent font-medium' : 'text-ink-secondary'}>
                          {pct}%
                        </span>
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedOption(opt.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.992] ${
                    isSelected
                      ? 'border-accent/70 bg-surface-elevated text-ink'
                      : 'border-border-subtle bg-surface hover:border-border-strong hover:bg-surface-elevated text-ink-secondary hover:text-ink'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-all duration-200 ${
                      isSelected
                        ? 'bg-accent text-white'
                        : 'bg-surface-elevated border border-border-subtle text-ink-muted'
                    }`}
                  >
                    {numLabel}
                  </span>
                  <span className="text-[14px] sm:text-[15px] font-medium break-words flex-1">
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Pinned action & notice area */}
          <div className="shrink-0 mt-4 pt-3 border-t border-border-subtle/50 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              {!showResults ? (
                <button
                  type="button"
                  onClick={handleVote}
                  disabled={!selectedOption || submitting}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:bg-accent/20 disabled:text-accent/65 disabled:cursor-not-allowed text-white font-medium text-[13.5px] leading-none transition-all active:scale-[0.98]"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {submitting ? 'Submitting…' : 'Cast vote'}
                </button>
              ) : (
                <span className="text-xs font-mono text-ink-muted sm:hidden">
                  {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
                </span>
              )}

              {/* Mobile copy / share buttons moved cleanly out of header */}
              <div className="flex sm:hidden items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="Copy poll link"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-elevated border border-border text-ink-secondary active:scale-95 transition-transform"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-accent" /> : <Link2 className="w-3.5 h-3.5" />}
                </button>
                {canNativeShare() && (
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share poll"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-elevated border border-border text-ink-secondary active:scale-95 transition-transform"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-muted">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-ink-muted" />
              <p>
                Anonymous poll — results update live. Browser storage helps prevent accidental duplicate votes, but without user accounts it cannot enforce strict one-person-one-vote protection.
              </p>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
