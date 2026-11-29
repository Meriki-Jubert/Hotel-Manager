import React, { useEffect, useState } from 'react';

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export interface ResponsiveTableColumn<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export interface ResponsiveTableProps<T> {
  columns: ResponsiveTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  renderCard: (row: T) => React.ReactNode;
  emptyState?: React.ReactNode;
  className?: string;
  tableClassName?: string;
}

const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

function getInitialIsDesktop(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

export function ResponsiveTable<T>({
  columns,
  rows,
  rowKey,
  renderCard,
  emptyState,
  className,
  tableClassName,
}: ResponsiveTableProps<T>) {
  const [isDesktop, setIsDesktop] = useState<boolean>(getInitialIsDesktop);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
    setIsDesktop(mql.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches);
    };

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    if (typeof mql.addListener === 'function') {
      mql.addListener(handleChange);
      return () => mql.removeListener(handleChange);
    }
    return undefined;
  }, []);

  if (rows.length === 0) {
    return <>{emptyState ?? null}</>;
  }

  if (!isDesktop) {
    return (
      <div className={cx('space-y-3', className)}>
        {rows.map((row) => (
          <div key={rowKey(row)}>{renderCard(row)}</div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cx(
        'rounded-xl border border-line bg-surface text-fg overflow-hidden',
        className
      )}
    >
      <div className="overflow-x-auto">
        <table
          className={cx('w-full text-left text-xs border-collapse', tableClassName)}
        >
          <thead className="sticky top-0 z-10 bg-surface-muted border-b border-line">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cx(
                    'table-head py-3.5 px-4 whitespace-nowrap',
                    col.headerClassName,
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line font-medium">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="hover:bg-surface-muted/70 transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cx('py-3.5 px-4 align-top', col.className)}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
