import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Search, Heart } from 'lucide-react';
import { Logo } from '../components/Logo';
import { SyncDeck, FlipPhrase } from '../components/SyncDeck';
import { useToast } from '../components/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { parseShareCode, SHARE_CODE_LENGTH } from '../utils/shareId';
import { getTextShare } from '../features/text-sharing/textShareService';
import { getFileShare } from '../features/file-sharing/fileShareService';
import { pollExists } from '../features/live-poll/pollService';
import { isFirestoreConfigured, isRealtimeDbConfigured } from '../firebase/config';

const CYCLE_MS = 2600;

export default function HomePage() {
  useDocumentTitle('');
  const navigate = useNavigate();
  const { toast } = useToast();
  const [codeInput, setCodeInput] = useState('');
  const [resolving, setResolving] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const inputRef = useRef(null);

  // Synchronized loop driving both Flat Deck cards & 3D cuboidal headline flip
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let intervalId = null;

    const start = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        setActiveStep((prev) => prev + 1);
      }, CYCLE_MS);
    };

    const stop = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    start();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Press `/` anywhere to jump straight into the code search input
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCodeChange = (e) => {
    const cleaned = e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, SHARE_CODE_LENGTH);
    setCodeInput(cleaned);
  };

  const handleOpenCode = async (e) => {
    e.preventDefault();
    const code = parseShareCode(codeInput);

    if (!code) {
      toast(`Enter a ${SHARE_CODE_LENGTH}-character alphanumeric code.`, 'error');
      return;
    }

    if (!isFirestoreConfigured && !isRealtimeDbConfigured) {
      toast('Connect Firebase first to look up share codes.', 'error', 4000);
      return;
    }

    setResolving(true);
    try {
      const checks = await Promise.allSettled([
        isFirestoreConfigured ? getTextShare(code) : Promise.resolve({ status: 'not_found' }),
        isFirestoreConfigured ? getFileShare(code) : Promise.resolve({ status: 'not_found' }),
        isRealtimeDbConfigured ? pollExists(code) : Promise.resolve(false),
      ]);

      const textRes = checks[0].status === 'fulfilled' ? checks[0].value : null;
      const fileRes = checks[1].status === 'fulfilled' ? checks[1].value : null;
      const hasPoll = checks[2].status === 'fulfilled' && checks[2].value === true;

      if (textRes && textRes.status !== 'not_found') {
        navigate(`/t/${code}`);
      } else if (fileRes && fileRes.status !== 'not_found') {
        navigate(`/f/${code}`);
      } else if (hasPoll) {
        navigate(`/p/${code}`);
      } else {
        toast('No share found for that code.', 'error');
      }
    } catch {
      toast('Could not look up that code right now.', 'error');
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="h-full min-h-0 w-full flex flex-col page-bottom-pad overflow-hidden">
      {/* Top Bar synced pixel-for-pixel with TopBar.jsx across all routes */}
      <header className="shrink-0 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-5 pb-2 min-h-[64px] grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="flex items-center justify-start">
          <span className="py-1 pr-2 inline-flex items-center">
            <Logo size="md" />
          </span>
        </div>

        {/* Desktop "Have a code?" pill — exact 6px symmetric padding on left, right, top & bottom */}
        <form onSubmit={handleOpenCode} className="hidden sm:flex justify-center">
          <div className="relative flex items-center w-[280px] h-10 rounded-full bg-surface border border-border-subtle focus-within:border-accent/55 focus-within:bg-surface-elevated transition-all">
            <span className="absolute left-1.5 w-7 h-7 flex items-center justify-center pointer-events-none">
              <Search className="w-4 h-4 text-ink-muted" />
            </span>

            <input
              ref={inputRef}
              type="text"
              value={codeInput}
              onChange={handleCodeChange}
              maxLength={SHARE_CODE_LENGTH}
              placeholder="Have a code?"
              aria-label="Enter 5-character share code"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              className="w-full h-full bg-transparent text-center text-[14px] text-ink placeholder:text-ink-muted focus:outline-none px-10"
            />

            <span className="absolute right-1.5 w-7 h-7 flex items-center justify-center">
              {resolving ? (
                <Loader2 className="w-4 h-4 text-accent animate-spin" />
              ) : codeInput.length === SHARE_CODE_LENGTH ? (
                <button
                  type="submit"
                  aria-label="Open share code"
                  className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center hover:bg-accent-hover transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <kbd className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-surface-elevated border border-border text-[11px] font-mono text-ink-muted pointer-events-none">
                  /
                </kbd>
              )}
            </span>
          </div>
        </form>

        <div className="flex items-center justify-end">
          <span className="hidden sm:inline-flex items-center gap-2 text-[12px] font-mono text-ink-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            Anonymous
          </span>
        </div>
      </header>

      {/* Focused Minimal Center */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-start pt-10 sm:justify-center sm:pt-2 px-5 sm:px-8 pb-2 overflow-hidden">
        <div className="w-full max-w-2xl max-h-full flex flex-col items-center justify-center text-center animate-fade-up">
          {/* Synchronized Animated Flat Deck (visible on BOTH desktop & mobile) */}
          <div className="shrink-0 mb-5 sm:mb-7">
            <SyncDeck activeStep={activeStep} />
          </div>

          {/* Mobile "Have a code?" pill — bigger internals & exact 6px symmetric gaps */}
          <form onSubmit={handleOpenCode} className="shrink-0 mb-5 w-full max-w-[290px] sm:hidden">
            <div className="relative flex items-center w-full h-11 rounded-full bg-surface border border-border-subtle focus-within:border-accent/55 transition-all">
              <span className="absolute left-1.5 w-8 h-8 flex items-center justify-center pointer-events-none">
                <Search className="w-[17px] h-[17px] text-ink-muted" />
              </span>

              <input
                type="text"
                value={codeInput}
                onChange={handleCodeChange}
                maxLength={SHARE_CODE_LENGTH}
                placeholder="Have a code?"
                aria-label="Enter 5-character share code"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck="false"
                className="w-full h-full bg-transparent text-center text-[14.5px] text-ink placeholder:text-ink-muted focus:outline-none px-11"
              />

              <span className="absolute right-1.5 w-8 h-8 flex items-center justify-center">
                {resolving ? (
                  <Loader2 className="w-4 h-4 text-accent animate-spin" />
                ) : (
                  <button
                    type="submit"
                    disabled={codeInput.length !== SHARE_CODE_LENGTH}
                    aria-label="Open share code"
                    className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center disabled:opacity-35 transition-opacity"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </span>
            </div>
          </form>

          {/* Headline with 3D cuboidal flipping line synced to Flat Deck */}
          <h1 className="shrink-0 font-display text-[30px] sm:text-[48px] md:text-[52px] font-semibold tracking-[-0.03em] text-ink leading-[1.14] flex flex-col items-center">
            <span>Instant links for</span>
            <FlipPhrase activeStep={activeStep} />
          </h1>

          <p className="shrink-0 mt-3 sm:mt-4 text-[13.5px] sm:text-[15px] text-ink-muted max-w-md leading-relaxed">
            Share text, files, or live polls in seconds. No sign-up, no accounts.
          </p>

          {/* Compact, sleek single primary button -> Text Sharing */}
          <button
            type="button"
            onClick={() => navigate('/text')}
            className="shrink-0 group mt-5 sm:mt-6 mb-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white font-medium text-[13.5px] leading-none transition-all duration-150 active:scale-[0.98]"
          >
            Start sharing
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </main>

      {/* Creator credit above floating dock */}
      <p className="shrink-0 pb-3 text-center text-[11px] sm:text-[12px] font-mono tracking-[0.1em] text-ink-muted flex items-center justify-center gap-1.5 select-none">
        <span>MADE WITH</span>
        <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 shrink-0" aria-label="love" />
        <span>BY</span>
        <span className="font-credit font-bold tracking-[0.03em] text-[14px] sm:text-[15.5px] text-white leading-none">
          Nitesh Katara
        </span>
      </p>
    </div>
  );
}
