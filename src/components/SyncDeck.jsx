import React from 'react';

export const SYNC_SLIDES = [
  { id: 'qr', phrase: 'everything you share.' },
  { id: 'text', phrase: 'notes you write.' },
  { id: 'file', phrase: 'files you drop.' },
  { id: 'poll', phrase: 'polls you run.' },
];

function CardFace({ id }) {
  if (id === 'qr') {
    return (
      <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2.5">
          {/* Crisp flat QR mark filled with balanced scan-line metadata on the right */}
          <svg viewBox="0 0 36 36" className="w-12 h-12 sm:w-[54px] sm:h-[54px] shrink-0" fill="none" aria-hidden="true">
            <rect x="1" y="1" width="13" height="13" rx="2.5" stroke="#2563EB" strokeWidth="2.4" />
            <rect x="5" y="5" width="5" height="5" rx="1" fill="#2563EB" />
            <rect x="22" y="1" width="13" height="13" rx="2.5" stroke="#F5F5F5" strokeWidth="2.4" />
            <rect x="26" y="5" width="5" height="5" rx="1" fill="#F5F5F5" />
            <rect x="1" y="22" width="13" height="13" rx="2.5" stroke="#F5F5F5" strokeWidth="2.4" />
            <rect x="5" y="26" width="5" height="5" rx="1" fill="#F5F5F5" />
            <rect x="21" y="21" width="4" height="4" rx="1" fill="#3B82F6" />
            <rect x="27" y="21" width="4" height="4" rx="1" fill="#F5F5F5" />
            <rect x="31" y="27" width="4" height="4" rx="1" fill="#525252" />
            <rect x="21" y="27" width="4" height="8" rx="1" fill="#F5F5F5" />
            <rect x="27" y="31" width="8" height="4" rx="1" fill="#2563EB" />
          </svg>
          <div className="flex-1 min-w-0 flex flex-col items-end gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent" />
            <span className="h-1.5 w-full rounded-full bg-[#F5F5F5]" />
            <span className="h-1.5 w-[72%] rounded-full bg-[#404040]" />
            <span className="h-1.5 w-[88%] rounded-full bg-[#2A2A2A]" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-7 rounded-full bg-accent" />
            <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#8A8A8A]">
              QR
            </span>
          </div>
          <span className="text-[8.5px] font-mono uppercase tracking-[0.12em] text-[#555555]">
            Scan
          </span>
        </div>
      </div>
    );
  }

  if (id === 'text') {
    return (
      <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="h-2 w-10 rounded-full bg-accent" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
        </div>
        <div className="space-y-2">
          <div className="h-2 w-full rounded-full bg-[#F5F5F5]" />
          <div className="h-2 w-[82%] rounded-full bg-[#525252]" />
          <div className="h-2 w-[62%] rounded-full bg-[#333333]" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-7 rounded-full bg-accent" />
          <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#8A8A8A]">
            Text
          </span>
        </div>
      </div>
    );
  }

  if (id === 'file') {
    return (
      <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <svg viewBox="0 0 28 22" className="w-7 h-5.5" fill="none" aria-hidden="true">
            <path
              d="M2 4a2 2 0 0 1 2-2h7l2.5 3H24a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4z"
              fill="#2563EB"
            />
          </svg>
          <span className="w-2.5 h-2.5 rounded-full bg-[#F5F5F5]" />
        </div>
        <div className="space-y-2">
          <div className="h-2 w-[78%] rounded-full bg-[#F5F5F5]" />
          <div className="h-2 w-[48%] rounded-full bg-[#404040]" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-7 rounded-full bg-[#1F1F1F]" />
          <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#8A8A8A]">
            Files
          </span>
        </div>
      </div>
    );
  }

  // Poll card
  return (
    <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="h-2 w-12 rounded-full bg-[#F5F5F5]" />
        <span className="w-2.5 h-2.5 rounded-full bg-accent" />
      </div>
      <div className="space-y-2">
        <div className="h-2 w-full rounded-full bg-[#1A1A1A] overflow-hidden">
          <div className="h-full w-[76%] rounded-full bg-accent" />
        </div>
        <div className="h-2 w-full rounded-full bg-[#1A1A1A] overflow-hidden">
          <div className="h-full w-[44%] rounded-full bg-[#F5F5F5]" />
        </div>
        <div className="h-2 w-full rounded-full bg-[#1A1A1A] overflow-hidden">
          <div className="h-full w-[24%] rounded-full bg-[#404040]" />
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-7 rounded-full bg-accent" />
        <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#8A8A8A]">
          Polls
        </span>
      </div>
    </div>
  );
}

// Physical stacked deck depths (0 = top, 1 = under top, 2 = third, 3 = bottom)
const DEPTH_STYLES = [
  {
    transform: 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)',
    zIndex: 4,
    backgroundColor: '#121212',
    borderColor: '#363636',
  },
  {
    transform: 'translate3d(12px, 7px, 0) rotate(4deg) scale(0.95)',
    zIndex: 3,
    backgroundColor: '#0D0D0D',
    borderColor: '#292929',
  },
  {
    transform: 'translate3d(-12px, 14px, 0) rotate(-4deg) scale(0.9)',
    zIndex: 2,
    backgroundColor: '#0A0A0A',
    borderColor: '#222222',
  },
  {
    transform: 'translate3d(0px, 20px, 0) rotate(0deg) scale(0.86)',
    zIndex: 1,
    backgroundColor: '#080808',
    borderColor: '#1D1D1D',
  },
];

/**
 * Physical opaque card deck loop:
 * On every tick, the BOTTOM card arcs cleanly around the side and lands ON TOP,
 * while the previous top card glides smoothly down underneath it. Zero glitching!
 */
export function SyncDeck({ activeStep }) {
  const count = SYNC_SLIDES.length;

  return (
    <div
      aria-hidden="true"
      className="relative w-[260px] h-[154px] sm:h-[144px] mx-auto select-none pointer-events-none"
    >
      {SYNC_SLIDES.map((slide, idx) => {
        // Depth 0 = active top; as activeStep increments, the card that was at depth 3 rises to depth 0!
        const depth = ((activeStep - idx) % count + count) % count;
        const isRisingToTop = activeStep > 0 && depth === 0;
        const style = DEPTH_STYLES[depth];

        return (
          <div
            key={slide.id}
            style={{
              transform: isRisingToTop ? undefined : style.transform,
              zIndex: isRisingToTop ? 5 : style.zIndex,
              backgroundColor: style.backgroundColor,
              borderColor: style.borderColor,
              transition: isRisingToTop
                ? undefined
                : 'transform 540ms cubic-bezier(0.22, 1, 0.36, 1) 120ms, background-color 480ms ease 120ms, border-color 480ms ease 120ms',
            }}
            className={`absolute left-1/2 top-3 sm:top-5 -ml-[74px] sm:-ml-[68px] w-[148px] sm:w-[136px] h-[118px] sm:h-[110px] rounded-[18px] border-2 will-change-transform ${
              isRisingToTop ? 'animate-deck-rise' : ''
            }`}
          >
            <CardFace id={slide.id} />
          </div>
        );
      })}
    </div>
  );
}

/**
 * True 4-sided 3D cuboidal flipping text box synced to `activeStep`.
 * Rotates forward smoothly by 90deg per step with zero rewind jump.
 */
export function FlipPhrase({ activeStep }) {
  return (
    <span
      className="relative inline-grid align-bottom overflow-visible text-ink-secondary [--face-h:1.18em] sm:[--face-h:1.16em]"
      style={{
        height: 'var(--face-h)',
        perspective: '900px',
      }}
    >
      <span
        style={{
          transformStyle: 'preserve-3d',
          transform: `translateZ(calc(var(--face-h) * -0.5)) rotateX(${activeStep * 90}deg)`,
          transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="col-start-1 row-start-1 relative inline-block w-full h-full will-change-transform"
      >
        {SYNC_SLIDES.map((slide, idx) => (
          <span
            key={slide.id}
            style={{
              transform: `rotateX(${-idx * 90}deg) translateZ(calc(var(--face-h) * 0.5))`,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-0 flex items-center justify-center whitespace-nowrap leading-none"
          >
            {slide.phrase}
          </span>
        ))}
      </span>
      {/* Invisible width spacer so the centered cuboid box reserves exact width of longest phrase */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-nowrap leading-none">
        everything you share.
      </span>
    </span>
  );
}
