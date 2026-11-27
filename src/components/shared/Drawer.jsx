'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Slide-out panel component opening from the right side of the window.
 * Great for adding records or viewing long detail files.
 *
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {function(): void} props.onClose
 * @param {string} props.title - Sidebar title text.
 * @param {React.ReactNode} props.children
 * @param {string} [props.className='']
 */
export function Drawer({
  isOpen,
  onClose,
  title,
  children,
  className = '',
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden transition-all duration-300 ${
        isOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-[3px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Slide-out block wrapper */}
      <div className="absolute inset-y-0 right-0 pl-6 sm:pl-10 max-w-full flex">
        <div
          className={`w-screen max-w-md bg-white dark:bg-slate-950 border-l border-slate-200/90 dark:border-slate-800/80 shadow-2xl flex flex-col transition-transform duration-300 ease-out transform ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          } ${className}`}
        >
          <div className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-3">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate">
              {title}
            </h3>
            <button
              onClick={onClose}
              type="button"
              className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 transition-all rounded-lg p-1.5 hover:bg-slate-50 dark:hover:bg-slate-900 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span className="sr-only">Close Drawer</span>
            </button>
          </div>

          <div className="flex-1 px-4 py-3.5 sm:px-6 sm:py-5 overflow-y-auto">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Drawer;
