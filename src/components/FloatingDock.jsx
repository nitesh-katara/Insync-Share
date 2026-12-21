import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlignLeft, FolderUp, BarChart3, Search } from 'lucide-react';

const DOCK_ITEMS = [
  {
    id: 'text',
    label: 'Text Sharing',
    path: '/text',
    match: (p) => p === '/text' || p.startsWith('/t/'),
    icon: AlignLeft,
  },
  {
    id: 'file',
    label: 'File Sharing',
    path: '/file',
    match: (p) => p === '/file' || p.startsWith('/f/'),
    icon: FolderUp,
  },
  {
    id: 'poll',
    label: 'Live Poll',
    path: '/poll',
    match: (p) => p === '/poll' || p.startsWith('/p/'),
    icon: BarChart3,
  },
];

// Exact symmetrical geometry (4 buttons + divider, no minimize option):
// Height = 58px (outer radius = 29px)
// Padding = 9px all around, buttons = 40×40px, gap = 8px, divider = 1px, border = 1px
// Width = 2 + 9 + (4 * 40) + (4 * 8) + 1 + 9 = 213px
export function FloatingDock() {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  return (
    <div className="fixed inset-x-0 dock-safe-bottom z-50 flex justify-center pointer-events-none px-4">
      <nav
        aria-label="Sharing modes"
        className="pointer-events-auto relative h-[58px] w-[213px] rounded-full bg-[#0A0A0A] border border-[#242424]"
      >
        <div className="flex items-center gap-[8px] h-full px-[9px]">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.match(location.pathname);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.path)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? 'bg-[#171717] text-white border border-[#333333]'
                    : 'text-ink-secondary hover:text-ink hover:bg-[#141414] border border-transparent active:scale-95'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.15 : 1.85} />
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-[6px] left-1/2 -translate-x-1/2 w-[3.5px] h-[3.5px] rounded-full bg-accent"
                  />
                )}
                <span className="pointer-events-none absolute bottom-[calc(100%+18px)] left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#0F0F0F] border border-[#2A2A2A] text-[11px] font-medium text-ink whitespace-nowrap opacity-0 group-hover:opacity-100 translate-y-1.5 group-hover:translate-y-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hidden sm:block">
                  {item.label}
                </span>
              </button>
            );
          })}

          <span aria-hidden="true" className="w-px h-5 bg-border-strong/70 shrink-0" />

          {/* Open code / Home jump */}
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Open a link or code"
            aria-current={isHome ? 'page' : undefined}
            className={`group relative flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isHome
                ? 'bg-[#171717] text-white border border-[#333333]'
                : 'text-ink-muted hover:text-ink hover:bg-[#141414] border border-transparent active:scale-95'
            }`}
          >
            <Search className="w-[17px] h-[17px]" strokeWidth={1.9} />
            <span className="pointer-events-none absolute bottom-[calc(100%+18px)] left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#0F0F0F] border border-[#2A2A2A] text-[11px] font-medium text-ink whitespace-nowrap opacity-0 group-hover:opacity-100 translate-y-1.5 group-hover:translate-y-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hidden sm:block">
              Open code
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
