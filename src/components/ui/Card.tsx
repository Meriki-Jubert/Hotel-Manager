import React from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

export interface CardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  header?: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  bodyClassName?: string;
  children?: React.ReactNode;
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  actions,
  header,
  padding = 'md',
  className,
  bodyClassName,
  children,
}) => {
  const hasHeader = Boolean(header || title || subtitle || actions);

  return (
    <section
      className={twMerge(
        clsx('rounded-xl border border-line bg-surface text-fg', className)
      )}
    >
      {hasHeader && (
        <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-4">
          {header ? (
            header
          ) : (
            <>
              <div className="min-w-0">
                {title && (
                  <h3 className="text-base font-semibold text-fg leading-snug">
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="caption mt-0.5">{subtitle}</p>
                )}
              </div>
              {actions && (
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {actions}
                </div>
              )}
            </>
          )}
        </div>
      )}
      {children !== undefined && children !== null && (
        <div className={twMerge(clsx(paddingClasses[padding], bodyClassName))}>
          {children}
        </div>
      )}
    </section>
  );
};
