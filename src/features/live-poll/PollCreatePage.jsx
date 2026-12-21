import React, { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { TopBar } from '../../components/TopBar';
import { ShareSuccessView } from '../../components/ShareSuccessView';
import { useToast } from '../../components/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  createPoll,
  MIN_POLL_OPTIONS,
  MAX_POLL_OPTIONS,
  MAX_QUESTION_LENGTH,
  MAX_OPTION_LENGTH,
} from './pollService';

export default function PollCreatePage() {
  useDocumentTitle('Live Poll');
  const { toast } = useToast();
  const questionRef = useRef(null);
  const optionRefs = useRef([]);

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null); // { id, expiresAt }
  const pendingFocusRef = useRef(null);

  // Auto-resize headline question textarea
  useEffect(() => {
    const el = questionRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [question]);

  // Smoothly focus newly added option row
  useEffect(() => {
    if (pendingFocusRef.current !== null) {
      const target = optionRefs.current[pendingFocusRef.current];
      target?.focus();
      pendingFocusRef.current = null;
    }
  }, [options.length]);

  const handleOptionChange = (index, value) => {
    if (value.length > MAX_OPTION_LENGTH) return;
    setOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
  };

  const handleAddOption = () => {
    if (options.length >= MAX_POLL_OPTIONS) {
      toast(`Maximum of ${MAX_POLL_OPTIONS} choices allowed.`, 'error');
      return;
    }
    const nextIdx = options.length;
    pendingFocusRef.current = nextIdx;
    setOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (index) => {
    if (options.length <= MIN_POLL_OPTIONS) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleOptionKeyDown = (e, index) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (index < options.length - 1) {
        optionRefs.current[index + 1]?.focus();
      } else if (options.length < MAX_POLL_OPTIONS) {
        handleAddOption();
      }
    } else if (e.key === 'Backspace' && options[index] === '' && options.length > MIN_POLL_OPTIONS) {
      e.preventDefault();
      const focusIdx = Math.max(0, index - 1);
      handleRemoveOption(index);
      setTimeout(() => optionRefs.current[focusIdx]?.focus(), 0);
    }
  };

  const filledCount = options.filter((o) => o.trim().length > 0).length;
  const canPublish =
    question.trim().length > 0 &&
    filledCount >= MIN_POLL_OPTIONS &&
    options.every((o) => o.trim().length > 0) &&
    !publishing;

  const handlePublish = async (e) => {
    if (e) e.preventDefault();
    if (publishing) return;

    if (!question.trim()) {
      toast('Enter a question for your poll.', 'error');
      questionRef.current?.focus();
      return;
    }

    if (options.some((o) => !o.trim())) {
      toast('Fill in or remove any empty choice before publishing.', 'error');
      return;
    }

    setPublishing(true);
    try {
      const result = await createPoll(question, options);
      setPublished(result);
    } catch (err) {
      toast(err?.message || 'Could not create poll. Please try again.', 'error', 4500);
    } finally {
      setPublishing(false);
    }
  };

  const handleReset = () => {
    setQuestion('');
    setOptions(['', '']);
    setPublished(null);
  };

  if (published) {
    return (
      <ShareSuccessView
        type="poll"
        shareId={published.id}
        expiresAt={published.expiresAt}
        onShareAnother={handleReset}
      />
    );
  }

  const readyPct = Math.round(
    ((question.trim() ? 1 : 0) + Math.min(filledCount, MIN_POLL_OPTIONS)) /
      (1 + MIN_POLL_OPTIONS) *
      100
  );

  return (
    <div className="h-full min-h-0 w-full flex flex-col overflow-hidden page-bottom-pad">
      <TopBar
        className="shrink-0"
        right={
          <button
            type="button"
            onClick={handlePublish}
            disabled={!canPublish}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium leading-none transition-all duration-200 ${
              canPublish
                ? 'bg-accent hover:bg-accent-hover text-white active:scale-[0.97]'
                : 'bg-accent/20 text-accent/65 cursor-not-allowed'
            }`}
          >
            {publishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {publishing ? 'Publishing…' : 'Publish'}
          </button>
        }
      />

      {/* Fixed-height Live Ballot Composer — only the choices list scrolls internally */}
      <main className="flex-1 min-h-0 w-full max-w-2xl mx-auto px-7 sm:px-8 pt-6 sm:pt-10 pb-3 flex flex-col overflow-hidden">
        <form onSubmit={handlePublish} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="shrink-0">
            {/* Live ballot eyebrow */}
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-ink-secondary">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent" />
                </span>
                Live ballot
              </span>
              <span className="text-[11px] font-mono text-ink-muted">
                {question.length}/{MAX_QUESTION_LENGTH}
              </span>
            </div>

            {/* Typographic headline question input directly on page */}
            <textarea
              ref={questionRef}
              rows={1}
              value={question}
              onChange={(e) => {
                if (e.target.value.length <= MAX_QUESTION_LENGTH) {
                  setQuestion(e.target.value);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  optionRefs.current[0]?.focus();
                }
              }}
              placeholder="Ask anything…"
              aria-label="Poll question"
              autoFocus
              className="w-full max-h-[120px] resize-none bg-transparent border-0 font-display text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] leading-[1.18] text-ink placeholder:text-ink-muted/60 focus:outline-none focus-visible:outline-none scroll-pane"
            />

            {/* Subtle progress hairline under the headline */}
            <div className="mt-4 h-px w-full bg-border-subtle relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-accent transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${readyPct}%` }}
              />
            </div>
          </div>

          {/* Dedicated scrollable choices region */}
          <div className="flex-1 min-h-0 mt-5 pr-2 scroll-pane">
            <div className="divide-y divide-border-subtle/70">
              {options.map((opt, index) => {
                const isFilled = opt.trim().length > 0;
                const numLabel = String(index + 1).padStart(2, '0');
                const canRemove = options.length > MIN_POLL_OPTIONS;

                return (
                  <div
                    key={index}
                    className="group relative flex items-center gap-3.5 py-3 px-2.5 sm:px-3 rounded-xl hover:bg-surface/60 focus-within:bg-surface/80 transition-colors duration-200 animate-choice-in"
                  >
                    {/* Numbered badge */}
                    <span
                      className={`font-mono text-[11px] font-medium w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ${
                        isFilled
                          ? 'bg-[#171717] text-ink border border-[#333333]'
                          : 'bg-surface text-ink-muted border border-border-subtle'
                      }`}
                    >
                      {numLabel}
                    </span>

                    {/* Clean borderless inline input */}
                    <input
                      ref={(el) => {
                        optionRefs.current[index] = el;
                      }}
                      type="text"
                      value={opt}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      onKeyDown={(e) => handleOptionKeyDown(e, index)}
                      placeholder={`Choice ${index + 1}`}
                      aria-label={`Choice ${index + 1}`}
                      className="flex-1 min-w-0 bg-transparent border-0 text-[15px] sm:text-[16px] text-ink placeholder:text-ink-muted/75 focus:outline-none focus-visible:outline-none py-1"
                    />

                    {/* Subtle inline remove button inside the row */}
                    {canRemove && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        aria-label={`Remove choice ${index + 1}`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted/70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 hover:text-red-300 hover:bg-red-500/12 transition-all duration-150 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Sleek ghost Add choice row */}
            {options.length < MAX_POLL_OPTIONS && (
              <button
                type="button"
                onClick={handleAddOption}
                className="group mt-3 mb-2 flex items-center gap-3.5 w-full py-2.5 px-2.5 sm:px-3 rounded-xl text-ink-muted hover:text-ink hover:bg-surface/50 transition-all duration-200 text-left"
              >
                <span className="w-7 h-7 rounded-lg border border-dashed border-border-strong group-hover:border-accent/60 group-hover:text-accent flex items-center justify-center transition-colors shrink-0">
                  <Plus className="w-3.5 h-3.5" />
                </span>
                <span className="text-[14px] font-medium">Add another choice</span>
                <span className="ml-auto text-[11px] font-mono text-ink-muted">
                  {options.length}/{MAX_POLL_OPTIONS}
                </span>
              </button>
            )}
          </div>

          {/* Pinned footer status */}
          <div className="shrink-0 mt-3 pt-3 border-t border-border-subtle/50 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink-muted">
            <span>
              {filledCount} {filledCount === 1 ? 'choice' : 'choices'} filled · real-time updates
            </span>
            <span className="hidden sm:inline">Enter to jump · Backspace on empty to remove</span>
          </div>
        </form>
      </main>
    </div>
  );
}
