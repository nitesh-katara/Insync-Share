import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { FloatingDock } from './components/FloatingDock';
import { ViewerSkeleton } from './components/StatusState';

// Lazy-loaded pages for fast initial bundle
const HomePage = lazy(() => import('./pages/HomePage'));
const TextEditorPage = lazy(() => import('./features/text-sharing/TextEditorPage'));
const TextViewerPage = lazy(() => import('./features/text-sharing/TextViewerPage'));
const FileUploadPage = lazy(() => import('./features/file-sharing/FileUploadPage'));
const FileViewerPage = lazy(() => import('./features/file-sharing/FileViewerPage'));
const PollCreatePage = lazy(() => import('./features/live-poll/PollCreatePage'));
const PollViewerPage = lazy(() => import('./features/live-poll/PollViewerPage'));

function RouteFallback() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center">
      <ViewerSkeleton lines={4} />
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <div key={location.pathname} className="flex-1 min-h-0 flex flex-col overflow-hidden animate-page-enter">
      <Routes location={location}>
        <Route path="/" element={<HomePage />} />

        {/* Text Sharing */}
        <Route path="/text" element={<TextEditorPage />} />
        <Route path="/t/:shareId" element={<TextViewerPage />} />

        {/* File Sharing */}
        <Route path="/file" element={<FileUploadPage />} />
        <Route path="/f/:shareId" element={<FileViewerPage />} />

        {/* Live Poll */}
        <Route path="/poll" element={<PollCreatePage />} />
        <Route path="/p/:pollId" element={<PollViewerPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="h-[100dvh] overflow-hidden flex flex-col relative">
          <Suspense fallback={<RouteFallback />}>
            <AnimatedRoutes />
          </Suspense>

          <FloatingDock />
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}
