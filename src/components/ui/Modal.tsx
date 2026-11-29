import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';
import { useOptionalT } from '../../i18n/LanguageContext';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  open?: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
  closeLabel?: string;
  children: React.ReactNode;
  className?: string;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export const Modal: React.FC<ModalProps> = ({
  open = true,
  onClose,
  title,
  subtitle,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  closeLabel,
  children,
  className,
}) => {
  const i18n = useOptionalT();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const prevFocused =
      typeof document !== 'undefined'
        ? (document.activeElement as HTMLElement | null)
        : null;
    previousActiveElementRef.current = prevFocused;

    const bodyFirst = bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    const footerFirst = footerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    const dialogFirst = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    const target = bodyFirst || footerFirst || dialogFirst || dialogRef.current;
    if (target && typeof target.focus === 'function') {
      target.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const restoreEl = previousActiveElementRef.current;
      if (
        restoreEl &&
        typeof restoreEl.focus === 'function' &&
        document.contains(restoreEl)
      ) {
        restoreEl.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const resolvedCloseLabel = closeLabel || i18n?.t('common.close') || 'Close';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={twMerge(
          clsx(
            'w-full max-h-[92vh] flex flex-col rounded-xl border border-line bg-surface text-fg shadow-xl overflow-hidden',
            'focus:outline-none',
            sizeClasses[size],
            className
          )
        )}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-line bg-surface flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-bold text-fg leading-snug">
              {title}
            </h2>
            {subtitle && <p className="caption mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={resolvedCloseLabel}
            className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] touch-target rounded-lg inline-flex items-center justify-center text-muted hover:text-fg hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrolling Body */}
        <div ref={bodyRef} className="px-5 py-4 overflow-y-auto flex-1 min-h-0">
          {children}
        </div>

        {/* Sticky Footer */}
        {footer && (
          <div
            ref={footerRef}
            className="px-5 py-3.5 border-t border-line bg-surface-muted shrink-0 flex items-center justify-end gap-2 flex-wrap"
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
