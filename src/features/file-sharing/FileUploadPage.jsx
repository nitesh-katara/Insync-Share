import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  FolderUp,
  Upload,
  FileText,
  Image as ImageIcon,
  Film,
  Archive,
  Trash2,
  Plus,
  Check,
  Loader2,
} from 'lucide-react';
import { TopBar } from '../../components/TopBar';
import { ShareSuccessView } from '../../components/ShareSuccessView';
import { useToast } from '../../components/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILE_SIZE_LABEL,
  uploadFileToCloudinary,
  validateFileForUpload,
} from '../../cloudinary/upload';
import { createFileShareRecord, MAX_FILES_PER_SHARE } from './fileShareService';
import { formatFileSize, formatFileTypeLabel } from '../../utils/format';

function pickFileIcon(mime = '') {
  if (mime.startsWith('image/')) return ImageIcon;
  if (mime.startsWith('video/')) return Film;
  if (mime.includes('zip') || mime.includes('compressed') || mime.includes('tar')) return Archive;
  return FileText;
}

export default function FileUploadPage() {
  useDocumentTitle('File Sharing');
  const { toast } = useToast();
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);

  const [selectedFiles, setSelectedFiles] = useState([]); // Array<File>
  const [fileStatuses, setFileStatuses] = useState({}); // { [index]: 'pending'|'uploading'|'done' }
  const [isDragging, setIsDragging] = useState(false);
  const [validating, setValidating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(''); // 'uploading' | 'saving'
  const [published, setPublished] = useState(null); // { id, expiresAt, files }

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const addFiles = useCallback(
    async (incomingList) => {
      if (uploading) return;
      const incoming = Array.from(incomingList || []).filter(Boolean);
      if (incoming.length === 0) return;

      const remaining = MAX_FILES_PER_SHARE - selectedFiles.length;
      if (remaining <= 0) {
        toast(`Maximum of ${MAX_FILES_PER_SHARE} files per link.`, 'error');
        return;
      }

      const toProcess = incoming.slice(0, remaining);
      if (incoming.length > remaining) {
        toast(`Only ${MAX_FILES_PER_SHARE} files can be shared at once. Added the first ${remaining}.`, 'error', 4000);
      }

      setValidating(true);
      const accepted = [];
      let rejectedReason = null;

      for (const file of toProcess) {
        const check = await validateFileForUpload(file);
        if (check.valid) {
          accepted.push(file);
        } else if (!rejectedReason) {
          rejectedReason = check.error;
        }
      }
      setValidating(false);

      if (rejectedReason) {
        toast(rejectedReason, 'error', 4500);
      }

      if (accepted.length > 0) {
        setSelectedFiles((prev) => [...prev, ...accepted].slice(0, MAX_FILES_PER_SHARE));
        setFileStatuses({});
        setProgress(0);
      }
    },
    [selectedFiles.length, toast, uploading]
  );

  // Support Ctrl+V / Cmd+V paste for files/images
  useEffect(() => {
    if (published) return undefined;

    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      const pasted = [];
      for (const item of items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) pasted.push(file);
        }
      }
      if (pasted.length > 0) {
        e.preventDefault();
        addFiles(pasted);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [published, addFiles]);

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index) => {
    if (uploading) return;
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0 || uploading) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    setProgress(0);
    setStage('uploading');

    const totalBytes = selectedFiles.reduce((sum, f) => sum + f.size, 0) || 1;
    const loadedPerFile = new Array(selectedFiles.length).fill(0);
    const initialStatuses = {};
    selectedFiles.forEach((_, idx) => {
      initialStatuses[idx] = 'uploading';
    });
    setFileStatuses(initialStatuses);

    try {
      // Upload all selected files to Cloudinary concurrently with combined byte progress
      const uploadedList = await Promise.all(
        selectedFiles.map(async (file, idx) => {
          const res = await uploadFileToCloudinary(file, {
            signal: controller.signal,
            onProgress: (_pct, loaded) => {
              loadedPerFile[idx] = loaded;
              const sumLoaded = loadedPerFile.reduce((a, b) => a + b, 0);
              setProgress(Math.min(100, Math.round((sumLoaded / totalBytes) * 100)));
            },
          });
          setFileStatuses((prev) => ({ ...prev, [idx]: 'done' }));
          return {
            fileName: file.name,
            fileUrl: res.fileUrl,
            publicId: res.publicId,
            fileSize: res.bytes,
            fileType: file.type || 'application/octet-stream',
          };
        })
      );

      // Save all file metadata under ONE 5-character code in Firestore
      setStage('saving');
      setProgress(100);
      const record = await createFileShareRecord(uploadedList);

      setPublished({
        id: record.id,
        expiresAt: record.expiresAt,
        files: uploadedList,
        totalSize: uploadedList.reduce((sum, f) => sum + f.fileSize, 0),
      });
    } catch (err) {
      if (err?.message !== 'Upload cancelled.') {
        toast(err?.message || 'Upload failed. Please try again.', 'error', 5000);
      }
      setProgress(0);
      setFileStatuses({});
    } finally {
      setUploading(false);
      setStage('');
      abortRef.current = null;
    }
  };

  const handleCancelUpload = () => {
    abortRef.current?.abort();
  };

  const handleReset = () => {
    setSelectedFiles([]);
    setFileStatuses({});
    setProgress(0);
    setPublished(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (published) {
    const isSingle = published.files.length === 1;
    const Icon = isSingle ? pickFileIcon(published.files[0].fileType) : FolderUp;

    return (
      <ShareSuccessView
        type="file"
        shareId={published.id}
        expiresAt={published.expiresAt}
        onShareAnother={handleReset}
        meta={
          <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-surface border border-border-subtle text-left">
            <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-border flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-ink-secondary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-ink truncate">
                {isSingle
                  ? published.files[0].fileName
                  : `${published.files.length} files ready`}
              </p>
              <p className="text-[11px] text-ink-muted font-mono">
                {formatFileSize(published.totalSize)}
                {isSingle
                  ? ` · ${formatFileTypeLabel(published.files[0].fileType, published.files[0].fileName)}`
                  : ' total'}
              </p>
            </div>
          </div>
        }
      />
    );
  }

  const totalSelectedSize = selectedFiles.reduce((sum, f) => sum + f.size, 0);
  const canAddMore = selectedFiles.length < MAX_FILES_PER_SHARE && !uploading;

  return (
    <div className="h-full min-h-0 w-full flex flex-col overflow-hidden page-bottom-pad animate-fade-in">
      <TopBar
        className="shrink-0"
        right={
          selectedFiles.length > 0 && !uploading ? (
            <button
              type="button"
              onClick={handleUpload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs sm:text-[13px] font-medium leading-none transition-all active:scale-[0.97] whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{selectedFiles.length === 1 ? 'Share file' : `Share ${selectedFiles.length} files`}</span>
            </button>
          ) : null
        }
      />

      <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-5 sm:px-8 py-4 overflow-hidden">
        <div className="w-full max-w-xl max-h-full flex flex-col items-center text-center">
          {/* Minimal neutral emblem */}
          <div className="shrink-0 w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center mb-3.5">
            <FolderUp className="w-5 h-5 text-ink" strokeWidth={1.85} />
          </div>

          <h1 className="shrink-0 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            {selectedFiles.length > 1 ? `Share ${selectedFiles.length} files` : 'Share files'}
          </h1>
          <p className="shrink-0 mt-1.5 text-xs sm:text-sm text-ink-secondary">
            Up to {MAX_FILES_PER_SHARE} files per link · max {MAX_FILE_SIZE_LABEL} each.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPT_ATTRIBUTE}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {/* Dropzone when no files selected */}
          {selectedFiles.length === 0 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className={`mt-6 w-full rounded-2xl border border-dashed px-6 py-10 sm:py-12 transition-all duration-200 cursor-pointer select-none ${
                isDragging
                  ? 'border-accent bg-surface scale-[1.01]'
                  : 'border-border-strong bg-surface/60 hover:border-ink-muted hover:bg-surface'
              }`}
            >
              {validating ? (
                <div className="flex flex-col items-center gap-2.5 text-ink-secondary">
                  <Loader2 className="w-5 h-5 animate-spin text-accent" />
                  <span className="text-sm">Validating files…</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    Drag and drop up to {MAX_FILES_PER_SHARE} files,{' '}
                    <span className="text-ink underline underline-offset-4 decoration-border-strong">
                      browse
                    </span>
                    <span className="hidden sm:inline">
                      , or paste with{' '}
                      <kbd className="ml-1 px-1.5 py-0.5 rounded bg-surface-elevated border border-border text-[11px] font-mono text-ink-secondary">
                        Ctrl V
                      </kbd>
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated border border-border-strong hover:border-accent/60 text-xs font-medium text-ink transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-ink-secondary" />
                    Browse files
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Selected Files Queue (scrollable inside fixed shell) + Combined Progress */}
          {selectedFiles.length > 0 && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (canAddMore) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className={`mt-5 w-full min-h-0 flex flex-col rounded-2xl bg-surface border p-4 text-left animate-pop-in transition-colors ${
                isDragging ? 'border-accent' : 'border-border-strong/80'
              }`}
            >
              {/* Scrollable file rows */}
              <div className="flex-1 min-h-0 max-h-[260px] divide-y divide-border-subtle/70 pr-1 scroll-pane">
                {selectedFiles.map((file, idx) => {
                  const Icon = pickFileIcon(file.type);
                  const status = fileStatuses[idx];

                  return (
                    <div key={`${file.name}-${idx}`} className="flex items-center gap-3 py-2.5">
                      <div className="w-9 h-9 rounded-lg bg-surface-elevated border border-border flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-ink-secondary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium text-ink truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-[11px] text-ink-muted font-mono">
                          {formatFileSize(file.size)} · {formatFileTypeLabel(file.type, file.name)}
                        </p>
                      </div>
                      {uploading ? (
                        status === 'done' ? (
                          <Check className="w-4 h-4 text-accent shrink-0" strokeWidth={2.5} />
                        ) : (
                          <Loader2 className="w-4 h-4 text-ink-muted animate-spin shrink-0" />
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(idx)}
                          aria-label={`Remove ${file.name}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-muted hover:text-red-300 hover:bg-red-500/12 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Actions when idle */}
              {!uploading && (
                <div className="shrink-0 mt-3 pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleUpload}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium leading-none transition-all active:scale-[0.98]"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {selectedFiles.length === 1 ? 'Upload & get code' : `Upload ${selectedFiles.length} & get code`}
                    </button>
                    {canAddMore && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-elevated border border-border hover:border-border-strong text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add ({selectedFiles.length}/{MAX_FILES_PER_SHARE})
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-ink-muted">
                    {formatFileSize(totalSelectedSize)} total
                  </span>
                </div>
              )}

              {/* Combined real XHR progress bar */}
              {uploading && (
                <div className="shrink-0 mt-3 pt-3 border-t border-border-subtle">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-ink-secondary inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
                      {stage === 'saving' ? 'Finalizing share code…' : `Uploading ${selectedFiles.length} ${selectedFiles.length === 1 ? 'file' : 'files'}…`}
                    </span>
                    <span className="font-mono text-ink">{stage === 'saving' ? '100%' : `${progress}%`}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-150 ease-out"
                      style={{ width: `${stage === 'saving' ? 100 : progress}%` }}
                    />
                  </div>
                  {stage === 'uploading' && (
                    <button
                      type="button"
                      onClick={handleCancelUpload}
                      className="mt-2.5 text-xs text-ink-muted hover:text-red-300 transition-colors"
                    >
                      Cancel upload
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <p className="shrink-0 mt-4 text-[11px] text-ink-muted">
            Links expire after 24 hours · Executables &amp; SVG scripts are blocked for safety
          </p>
        </div>
      </main>
    </div>
  );
}
