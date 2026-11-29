import React from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';
import { Button, ButtonVariant } from './Button';

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
}

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  hint?: React.ReactNode;
  action?: EmptyStateAction | React.ReactNode;
  className?: string;
}

function isActionConfig(
  action: EmptyStateAction | React.ReactNode
): action is EmptyStateAction {
  return (
    typeof action === 'object' &&
    action !== null &&
    !React.isValidElement(action) &&
    'label' in action &&
    'onClick' in action
  );
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  hint,
  action,
  className,
}) => {
  return (
    <div
      className={twMerge(
        clsx(
          'rounded-xl border border-line bg-surface text-fg p-8 text-center flex flex-col items-center justify-center gap-3',
          className
        )
      )}
    >
      {icon && (
        <div className="w-11 h-11 rounded-lg border border-line bg-surface-muted text-muted flex items-center justify-center shrink-0">
          {icon}
        </div>
      )}
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-fg">{title}</h3>
        {hint && <p className="caption">{hint}</p>}
      </div>
      {action && (
        <div className="pt-1">
          {isActionConfig(action) ? (
            <Button
              variant={action.variant ?? 'primary'}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ) : (
            action
          )}
        </div>
      )}
    </div>
  );
};
