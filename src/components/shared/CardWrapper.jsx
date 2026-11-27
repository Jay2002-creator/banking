'use client';

import React from 'react';

const BODY_PADDING_RE = /^(p|px|py|pt|pr|pb|pl)-(\d+(\.\d+)?)$/;
const BODY_LAYOUT_RE = /^(space-y|space-x|flex$|flex-col|flex-row|flex-wrap|items-|justify-|gap-|text-center|text-left|text-right|grid$|grid-cols-|divide-)/;

function splitCardClasses(className = '') {
  const tokens = className.split(/\s+/).filter(Boolean);
  const outer = [];
  const bodyPadding = [];
  const bodyLayout = [];

  for (const token of tokens) {
    if (BODY_PADDING_RE.test(token)) {
      bodyPadding.push(token);
    } else if (BODY_LAYOUT_RE.test(token)) {
      bodyLayout.push(token);
      if (token === 'h-full') {
        outer.push(token);
      }
    } else {
      outer.push(token);
    }
  }

  return {
    outerClass: outer.join(' '),
    bodyPaddingTokens: bodyPadding,
    bodyLayoutClass: bodyLayout.join(' '),
  };
}

function resolveBodyPadding(tokens, noPadding) {
  if (noPadding || tokens.includes('p-0')) {
    return 'p-0';
  }
  if (tokens.includes('py-24')) {
    return 'py-14 px-4 sm:py-24 sm:px-6';
  }
  if (tokens.includes('py-20')) {
    return 'py-12 px-4 sm:py-20 sm:px-6';
  }
  if (tokens.includes('py-8')) {
    return 'py-6 px-4 sm:py-8 sm:px-6';
  }
  if (tokens.includes('p-4')) {
    return 'p-3 sm:p-4';
  }
  if (tokens.includes('p-5')) {
    return 'p-3.5 sm:p-5';
  }
  if (tokens.includes('p-6')) {
    return 'p-4 sm:p-6';
  }
  if (tokens.length > 0) {
    return tokens.join(' ');
  }
  return 'px-3.5 py-3 sm:px-6 sm:py-5';
}

/**
 * Standard container wrapper that formats contents in a clean card layout with borders, headers, and footer blocks.
 *
 * @param {Object} props
 * @param {string} [props.title]
 * @param {string} [props.subtitle]
 * @param {React.ReactNode} [props.action=null] - Header action items (e.g. settings cog).
 * @param {React.ReactNode} [props.footer=null] - Footer component block.
 * @param {React.ReactNode} props.children
 * @param {string} [props.className='']
 * @param {string} [props.bodyClassName='']
 * @param {boolean} [props.noPadding=false]
 */
export function CardWrapper({
  title,
  subtitle,
  action = null,
  footer = null,
  children,
  className = '',
  bodyClassName = '',
  noPadding = false,
  ...rest
}) {
  const { outerClass, bodyPaddingTokens, bodyLayoutClass } = splitCardClasses(className);
  const resolvedPadding = resolveBodyPadding(bodyPaddingTokens, noPadding);
  const hasHeaderOrFooter = Boolean(title || subtitle || action || footer);
  const resolvedLayout = hasHeaderOrFooter ? '' : bodyLayoutClass;

  return (
    <div
      className={`bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden ${outerClass}`}
      {...rest}
    >
      {(title || subtitle || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800/60">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      <div className={`${resolvedPadding} ${resolvedLayout} ${bodyClassName}`.trim()}>
        {children}
      </div>

      {footer && (
        <div className="px-4 py-3 sm:px-6 sm:py-4 bg-slate-50/40 dark:bg-slate-900/10 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          {footer}
        </div>
      )}
    </div>
  );
}

export default CardWrapper;
