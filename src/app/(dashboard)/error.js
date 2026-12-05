'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export default function DashboardError({ error, reset }) {
  useEffect(() => {
    console.error('[Dashboard ErrorBoundary]', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-sm">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Something went wrong
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
            {error?.message || 'An unexpected error occurred while rendering this page.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-primary"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            Try Again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-outline"
          >
            Reload App
          </button>
        </div>
      </div>
    </div>
  );
}

