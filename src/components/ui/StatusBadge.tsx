import React from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';
import { BookingStatus, RoomStatus } from '../../types/hms';
import { useOptionalT } from '../../i18n/LanguageContext';
import { tBookingStatus, tRoomStatus } from '../../i18n/labels';
import { translate } from '../../i18n/translate';

export type StatusBadgeProps =
  | {
      type: 'room';
      status: RoomStatus | string;
      className?: string;
    }
  | {
      type: 'booking';
      status: BookingStatus | string;
      className?: string;
    };

const roomStatusStyles: Record<string, { badge: string; dot: string }> = {
  available: {
    badge: 'bg-status-available-bg text-status-available-fg border-status-available-dot/30',
    dot: 'bg-status-available-dot',
  },
  occupied: {
    badge: 'bg-status-occupied-bg text-status-occupied-fg border-status-occupied-dot/30',
    dot: 'bg-status-occupied-dot',
  },
  reserved: {
    badge: 'bg-status-reserved-bg text-status-reserved-fg border-status-reserved-dot/30',
    dot: 'bg-status-reserved-dot',
  },
  dirty: {
    badge: 'bg-status-dirty-bg text-status-dirty-fg border-status-dirty-dot/30',
    dot: 'bg-status-dirty-dot',
  },
  cleaning: {
    badge: 'bg-status-cleaning-bg text-status-cleaning-fg border-status-cleaning-dot/30',
    dot: 'bg-status-cleaning-dot',
  },
  maintenance: {
    badge: 'bg-status-maintenance-bg text-status-maintenance-fg border-status-maintenance-dot/30',
    dot: 'bg-status-maintenance-dot',
  },
};

const bookingStatusStyles: Record<string, { badge: string; dot: string }> = {
  reserved: {
    badge: 'bg-status-reserved-bg text-status-reserved-fg border-status-reserved-dot/30',
    dot: 'bg-status-reserved-dot',
  },
  checked_in: {
    badge: 'bg-status-available-bg text-status-available-fg border-status-available-dot/30',
    dot: 'bg-status-available-dot',
  },
  checked_out: {
    badge: 'bg-status-maintenance-bg text-status-maintenance-fg border-status-maintenance-dot/30',
    dot: 'bg-status-maintenance-dot',
  },
  cancelled: {
    badge: 'bg-danger-bg text-danger-fg border-danger-line',
    dot: 'bg-status-occupied-dot',
  },
};

const fallbackStyle = {
  badge: 'bg-surface-muted text-muted border-line',
  dot: 'bg-muted',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  type,
  status,
  className,
}) => {
  const i18n = useOptionalT();
  const tFn = i18n
    ? i18n.t
    : (key: string, vars?: Record<string, string | number>) => translate('en', key, vars);

  const label =
    type === 'room' ? tRoomStatus(tFn, status) : tBookingStatus(tFn, status);

  const styleMap = type === 'room' ? roomStatusStyles : bookingStatusStyles;
  const style = styleMap[status] || fallbackStyle;

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap',
          style.badge,
          className
        )
      )}
    >
      <span
        aria-hidden="true"
        className={clsx('w-2 h-2 rounded-full shrink-0', style.dot)}
      />
      <span>{label}</span>
    </span>
  );
};
