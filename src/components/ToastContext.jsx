import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { Check, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeNow = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id) => {
      // Trigger smooth exit animation before unmounting
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, leaving: true } : t))
      );
      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);
      const exitTimer = setTimeout(() => removeNow(id), 210);
      timersRef.current.set(id, exitTimer);
    },
    [removeNow]
  );

  const toast = useCallback(
    (message, variant = 'default', duration = 3200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, variant, leaving: false }]);

      const timer = setTimeout(() => {
        dismiss(id);
      }, duration);
      timersRef.current.set(id, timer);
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      {/* Bottom-center toast stack hovering cleanly above the floating dock */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 toast-safe-bottom z-[100] flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((item) => {
          const isError = item.variant === 'error';
          const isSuccess = item.variant === 'success';

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-center gap-2.5 pl-3 pr-2.5 py-2 rounded-full border text-[12.5px] font-medium max-w-md ${
                item.leaving ? 'animate-toast-out' : 'animate-toast-in'
              } ${
                isError
                  ? 'bg-[#120A0B] border-red-500/35 text-red-200'
                  : isSuccess
                    ? 'bg-[#0D0D0D] border-[#2C2C2C] text-ink'
                    : 'bg-[#0D0D0D] border-[#262626] text-ink'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  isError
                    ? 'bg-red-500/18 text-red-400'
                    : isSuccess
                      ? 'bg-accent text-white'
                      : 'bg-[#1A1A1A] text-ink-secondary'
                }`}
              >
                {isError ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : isSuccess ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                ) : (
                  <Info className="w-3.5 h-3.5" />
                )}
              </span>

              <span className="leading-snug break-words">{item.message}</span>

              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="ml-0.5 p-1 rounded-full text-ink-muted hover:text-ink hover:bg-white/5 transition-colors shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
