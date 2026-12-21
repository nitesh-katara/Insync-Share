import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Download,
  Link2,
  Check,
  Clock,
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Film,
  Archive,
  FolderUp,
  Loader2,
} from 'lucide-react';
import { TopBar } from '../../components/TopBar';
import { StatusState, ViewerSkeleton } from '../../components/StatusState';
import { useToast } from '../../components/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getFileShare } from './fileShareService';
import {
  buildDownloadUrl,
  downloadSharedFile,
  isSafeCloudinaryUrl,
} from '../../cloudinary/upload';
import { buildShareUrl } from '../../utils/shareId';
import { copyToClipboard, formatFileSize, formatFileTypeLabel } from '../../utils/format';
import { formatTimeRemaining } from '../../utils/expiration';

function pickFileIcon(mime = '') {
  if (mime.startsWith('image/')) return ImageIcon;
  if (mime.startsWith('video/')) return Film;
  if (mime.includes('zip') || mime.includes('compressed') || mime.includes('tar')) return Archive;
  return FileText;
}

export default function FileViewerPage() {
  const { shareId } = useParams();
  useDocumentTitle('Shared Files');
  const { toast } = useToast();

  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState(null);

  const handleDownload = async (file, key) => {
    if (downloadingKey) return;
    setDownloadingKey(key);
    try {
      await downloadSharedFile(file.fileUrl, file.fileName, file.fileType);
    } catch {
      toast('Could not download file. Please try again.', 'error');
    } finally {
      setDownloadingKey(null);
    }
  };

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', data: null, error: null });

    getFileShare(shareId)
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
        setState({ status: 'error', data: null, error: err?.message || 'Unable to load file.' });
      });

    return () => {
      active = false;
    };
  }, [shareId]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(buildShareUrl('file', shareId));
    if (ok) {
      setCopiedLink(true);
      toast('Link copied', 'success');
      setTimeout(() => setCopiedLink(false), 1800);
    } else {
      toast('Could not copy link.', 'error');
    }
  };

  const share = state.data;
  const files = share?.files || [];
  const isSingle = files.length === 1;

  const topActions = (
    <>
      {state.status === 'ok' && (
        <button
          type="button"
          onClick={handleCopyLink}
          aria-label="Copy link"
          className="hidden sm:inline-flex items-center justify-center gap-1.5 w-[98px] h-[30px] rounded-lg bg-surface-elevated border border-border hover:border-border-strong text-xs font-medium text-ink-secondary hover:text-ink whitespace-nowrap transition-colors"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-accent shrink-0" /> : <Link2 className="w-3.5 h-3.5 shrink-0" />}
          <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
        </button>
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

      {state.status === 'expired' && (
        <StatusState
          variant="expired"
          title="This file share has expired"
          message="Temporary file links are hidden once their expiration window passes."
          actionTo="/text"
          actionLabel="Start sharing"
        />
      )}

      {state.status === 'not_found' && (
        <StatusState
          variant="not_found"
          title="Files not found"
          message="We could not find files matching that code. Double-check the code and try again."
          actionTo="/text"
          actionLabel="Start sharing"
        />
      )}

      {state.status === 'error' && (
        <StatusState variant="error" message={state.error} actionTo="/" actionLabel="Back home" />
      )}

      {/* Single File View — clean, borderless, no preview */}
      {state.status === 'ok' && share && isSingle && (() => {
        const file = files[0];
        const safeUrl = isSafeCloudinaryUrl(file.fileUrl) ? file.fileUrl : null;
        const downloadUrl = safeUrl ? buildDownloadUrl(safeUrl, file.fileName, file.fileType) : null;
        const Icon = pickFileIcon(file.fileType);
        const isDownloading = downloadingKey === 'single';
        if (!safeUrl) return null;

        return (
          <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-5 sm:px-8 py-8 scroll-pane animate-fade-up">
            <div className="w-full max-w-md flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl bg-surface border border-border flex items-center justify-center mb-5">
                <Icon className="w-6 h-6 text-ink" strokeWidth={1.85} />
              </div>

              <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink break-words leading-snug max-w-full">
                {file.fileName}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-ink-muted font-mono">
                <span>{formatFileSize(file.fileSize)}</span>
                <span>·</span>
                <span>{formatFileTypeLabel(file.fileType, file.fileName)}</span>
                {share.expiresAt && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimeRemaining(share.expiresAt)}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-6 flex items-center justify-center gap-2">
                <a
                  href={downloadUrl || safeUrl}
                  download={file.fileName}
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDownload(file, 'single');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 w-[138px] h-9 rounded-lg bg-accent hover:bg-accent-hover text-white text-[13px] font-medium leading-none whitespace-nowrap transition-colors active:scale-[0.98]"
                >
                  {isDownloading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Download className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isDownloading ? 'Saving…' : 'Download file'}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="Copy link"
                  className="inline-flex sm:hidden items-center justify-center w-9 h-9 rounded-lg bg-surface-elevated border border-border text-ink-secondary active:scale-95 transition-transform"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-accent" /> : <Link2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </main>
        );
      })()}

      {/* Multi-File View (2–5 files on one code) — clean, borderless list with internal scroll */}
      {state.status === 'ok' && share && !isSingle && (
        <main className="flex-1 min-h-0 w-full max-w-2xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-3 flex flex-col overflow-hidden animate-fade-up">
          <div className="shrink-0">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-ink-secondary mb-2.5">
              <FolderUp className="w-3.5 h-3.5 text-ink-muted" />
              <span>{files.length} files</span>
              <span className="text-border-strong">·</span>
              <span className="normal-case tracking-normal text-ink-muted">
                {formatFileSize(share.totalSize)} total
              </span>
            </div>
            <div className="h-px w-full bg-border-subtle" />
          </div>

          <div className="flex-1 min-h-0 mt-3 divide-y divide-border-subtle/70 pr-1.5 scroll-pane">
            {files.map((file, idx) => {
              const safeUrl = isSafeCloudinaryUrl(file.fileUrl) ? file.fileUrl : null;
              const downloadUrl = safeUrl ? buildDownloadUrl(safeUrl, file.fileName, file.fileType) : null;
              const Icon = pickFileIcon(file.fileType);
              const rowKey = `${file.publicId || file.fileName}-${idx}`;
              const isDownloading = downloadingKey === rowKey;
              if (!safeUrl) return null;

              return (
                <div key={rowKey} className="flex items-center gap-3.5 py-3.5">
                  <div className="w-9 h-9 rounded-lg bg-surface border border-border flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-ink-secondary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-ink truncate" title={file.fileName}>
                      {file.fileName}
                    </p>
                    <p className="text-[11px] text-ink-muted font-mono">
                      {formatFileSize(file.fileSize)} · {formatFileTypeLabel(file.fileType, file.fileName)}
                    </p>
                  </div>
                  <a
                    href={downloadUrl || safeUrl}
                    download={file.fileName}
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      handleDownload(file, rowKey);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 w-8 sm:w-[104px] h-[30px] rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium leading-none whitespace-nowrap transition-colors active:scale-[0.97] shrink-0"
                  >
                    {isDownloading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="hidden sm:inline">{isDownloading ? 'Saving…' : 'Download'}</span>
                  </a>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 mt-3 pt-3 border-t border-border-subtle/60 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted font-mono">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                {share.id}
              </span>
              {share.expiresAt && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatTimeRemaining(share.expiresAt)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Copy link"
              className="inline-flex sm:hidden items-center justify-center w-8 h-8 rounded-lg bg-surface-elevated border border-border text-ink-secondary active:scale-95 transition-transform"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-accent" /> : <Link2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
