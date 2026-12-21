import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} — Insync Share` : 'Insync Share — Instant Anonymous Sharing';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
