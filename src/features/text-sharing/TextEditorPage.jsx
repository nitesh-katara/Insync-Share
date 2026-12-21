import React, { useState, useRef, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { TopBar } from '../../components/TopBar';
import { ShareSuccessView } from '../../components/ShareSuccessView';
import { useToast } from '../../components/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { createTextShare, MAX_TEXT_LENGTH } from './textShareService';

export default function TextEditorPage() {
  useDocumentTitle('Text Sharing');
  const { toast } = useToast();
  const textareaRef = useRef(null);

  const [content, setContent] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null); // { id, expiresAt }

  // Autofocus on load
  useEffect(() => {
    if (!published && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [published]);

  const handlePublish = async () => {
    if (publishing) return;
    if (!content.trim()) {
      toast('Write or paste something before publishing.', 'error');
      textareaRef.current?.focus();
      return;
    }

    setPublishing(true);
    try {
      const result = await createTextShare(content);
      setPublished(result);
    } catch (err) {
      toast(err?.message || 'Could not publish text. Please try again.', 'error', 4500);
    } finally {
      setPublishing(false);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handlePublish();
    }
  };

  const handleReset = () => {
    setContent('');
    setPublished(null);
  };

  if (published) {
    return (
      <ShareSuccessView
        type="text"
        shareId={published.id}
        expiresAt={published.expiresAt}
        onShareAnother={handleReset}
      />
    );
  }

  const canPublish = content.trim().length > 0 && !publishing;
  const lineCount = content ? content.split('\n').length : 0;

  return (
    <div className="h-full min-h-0 w-full flex flex-col overflow-hidden page-bottom-pad">
      <TopBar
        className="shrink-0"
        right={
          <button
            type="button"
            onClick={handlePublish}
            disabled={!canPublish}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium leading-none transition-all duration-150 ${
              canPublish
                ? 'bg-accent hover:bg-accent-hover text-white active:scale-[0.97]'
                : 'bg-accent/25 text-accent/70 cursor-not-allowed'
            }`}
          >
            {publishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {publishing ? 'Publishing…' : 'Publish'}
          </button>
        }
      />

      {/* Fixed-height editor surface — internal scrollbar appears only inside textarea when lines overflow */}
      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-5 sm:pt-8 pb-3 flex flex-col overflow-hidden">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            if (e.target.value.length <= MAX_TEXT_LENGTH) {
              setContent(e.target.value);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Write or paste anything you want to share..."
          aria-label="Text to share"
          spellCheck="true"
          className="flex-1 min-h-0 w-full resize-none bg-transparent border-0 p-0 text-[14.5px] sm:text-[17px] leading-[1.7] text-ink placeholder:text-ink-muted/85 focus:outline-none focus-visible:outline-none font-sans scroll-pane"
        />

        {/* Pinned status strip */}
        {content.length > 0 && (
          <div className="shrink-0 mt-3 pt-3 border-t border-border-subtle/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted font-mono">
            <span>
              {content.length.toLocaleString()} chars · {lineCount} {lineCount === 1 ? 'line' : 'lines'}
            </span>
            <span className="hidden sm:inline">Ctrl / ⌘ + Enter to publish</span>
          </div>
        )}
      </main>
    </div>
  );
}
