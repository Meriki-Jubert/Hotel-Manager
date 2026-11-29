import React, { createContext, useContext, useId } from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

interface FieldContextValue {
  id: string;
  hintId?: string;
  errorId?: string;
  hasError: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export interface FieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}) => {
  const autoId = useId();
  const controlId = htmlFor || `field-${autoId}`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  return (
    <FieldContext.Provider
      value={{
        id: controlId,
        hintId,
        errorId,
        hasError: Boolean(error),
      }}
    >
      <div className={twMerge(clsx('space-y-1.5', className))}>
        <label htmlFor={controlId} className="label block">
          <span>{label}</span>
          {required && (
            <span className="text-danger-fg ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {children}
        {error ? (
          <p id={errorId} className="text-xs font-medium text-danger-fg" role="alert">
            {error}
          </p>
        ) : (
          hint && (
            <p id={hintId} className="caption">
              {hint}
            </p>
          )
        )}
      </div>
    </FieldContext.Provider>
  );
};

export type ControlSize = 'sm' | 'md';

const controlSizeClasses: Record<ControlSize, string> = {
  sm: 'min-h-[44px] md:min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-3 py-1.5 text-xs',
  md: 'min-h-[44px] px-3 py-2 text-sm',
};

export function getControlClasses(
  size: ControlSize = 'md',
  hasError = false,
  className?: string
): string {
  return twMerge(
    clsx(
      'w-full rounded-lg border bg-surface text-fg transition-colors',
      'placeholder:text-muted/70',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:border-primary-600',
      'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-surface-muted',
      hasError
        ? 'border-danger-fg focus-visible:ring-danger-fg focus-visible:border-danger-fg'
        : 'border-line',
      controlSizeClasses[size],
      className
    )
  );
}

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: ControlSize;
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ size = 'md', error, id, className, ...rest }, ref) => {
    const field = useContext(FieldContext);
    const hasError = error ?? field?.hasError ?? false;
    const describedBy =
      rest['aria-describedby'] ??
      ([field?.errorId, field?.hintId].filter(Boolean).join(' ') || undefined);

    return (
      <input
        ref={ref}
        id={id ?? field?.id}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        className={getControlClasses(size, hasError, className)}
        {...rest}
      />
    );
  }
);
Input.displayName = 'Input';

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  size?: ControlSize;
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ size = 'md', error, id, className, children, ...rest }, ref) => {
    const field = useContext(FieldContext);
    const hasError = error ?? field?.hasError ?? false;
    const describedBy =
      rest['aria-describedby'] ??
      ([field?.errorId, field?.hintId].filter(Boolean).join(' ') || undefined);

    return (
      <select
        ref={ref}
        id={id ?? field?.id}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        className={getControlClasses(size, hasError, className)}
        {...rest}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  size?: ControlSize;
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ size = 'md', error, id, className, rows = 3, ...rest }, ref) => {
    const field = useContext(FieldContext);
    const hasError = error ?? field?.hasError ?? false;
    const describedBy =
      rest['aria-describedby'] ??
      ([field?.errorId, field?.hintId].filter(Boolean).join(' ') || undefined);

    return (
      <textarea
        ref={ref}
        id={id ?? field?.id}
        rows={rows}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        className={getControlClasses(size, hasError, className)}
        {...rest}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
