import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useHMS, NavTab } from '../context/HMSContext';
import { useT } from '../i18n/LanguageContext';
import { getStockLevels } from '../utils/stock';
import {
  LayoutGrid,
  CalendarCheck2,
  Receipt,
  UtensilsCrossed,
  Package,
  Sparkles,
  Wrench,
  Moon,
  BarChart3,
  FileSpreadsheet,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface TabItem {
  id: NavTab;
  label: string;
  icon: React.ElementType;
  badge?: number | string;
  badgeColor?: string;
}

export const NavigationTabs: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    rooms,
    reservations,
    maintenanceTickets,
    posItems,
    stockMovements,
    activeBranchId,
    allowedTabs
  } = useHMS();
  const { t } = useT();

  const scrollRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Partial<Record<NavTab, HTMLButtonElement | null>>>({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollShadows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollShadows();
    const el = scrollRef.current;
    if (!el) return;

    const onScroll = () => updateScrollShadows();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollShadows);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateScrollShadows());
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateScrollShadows);
      observer?.disconnect();
    };
  }, [updateScrollShadows, allowedTabs.length]);

  useEffect(() => {
    const btn = tabRefs.current[activeTab];
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTab]);

  const scrollByAmount = (delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    if (typeof el.scrollBy === 'function') {
      el.scrollBy({ left: delta, behavior: 'smooth' });
    } else {
      el.scrollLeft += delta;
    }
  };

  const dirtyRoomsCount = rooms.filter((r) => r.status === 'dirty' || r.status === 'cleaning').length;
  const activeReservationsCount = reservations.filter((r) => r.bookingStatus === 'checked_in').length;
  const activeTicketsCount = maintenanceTickets.filter((t) => t.status !== 'Resolved').length;
  const lowOutStockCount =
    activeBranchId !== 'all'
      ? getStockLevels(
          posItems.filter((i) => i.isActive !== false),
          stockMovements,
          activeBranchId
        ).filter((r) => r.state === 'low' || r.state === 'out').length
      : 0;

  const allTabsConfig: Record<NavTab, TabItem> = {
    matrix: {
      id: 'matrix',
      label: t('nav.matrix'),
      icon: LayoutGrid,
    },
    reservations: {
      id: 'reservations',
      label: t('nav.reservations'),
      icon: CalendarCheck2,
      badge: activeReservationsCount,
      badgeColor: 'bg-emerald-500/20 text-emerald-700'
    },
    folios: {
      id: 'folios',
      label: t('nav.folios'),
      icon: Receipt,
    },
    pos: {
      id: 'pos',
      label: t('nav.pos'),
      icon: UtensilsCrossed,
    },
    inventory: {
      id: 'inventory',
      label: t('nav.inventory'),
      icon: Package,
      badge: lowOutStockCount > 0 ? lowOutStockCount : undefined,
      badgeColor: 'bg-amber-500/20 text-amber-700'
    },
    housekeeping: {
      id: 'housekeeping',
      label: t('nav.housekeeping'),
      icon: Sparkles,
      badge: dirtyRoomsCount > 0 ? dirtyRoomsCount : undefined,
      badgeColor: 'bg-amber-500/20 text-amber-700'
    },
    maintenance: {
      id: 'maintenance',
      label: t('nav.maintenance'),
      icon: Wrench,
      badge: activeTicketsCount > 0 ? activeTicketsCount : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-700'
    },
    audit: {
      id: 'audit',
      label: t('nav.audit'),
      icon: Moon,
    },
    analytics: {
      id: 'analytics',
      label: t('nav.analytics'),
      icon: BarChart3,
    },
    reports: {
      id: 'reports',
      label: t('nav.reports'),
      icon: FileSpreadsheet,
    },
    guests: {
      id: 'guests',
      label: t('nav.guests'),
      icon: Users,
    },
    settings: {
      id: 'settings',
      label: t('nav.settings'),
      icon: Settings,
    }
  };

  // Filter only allowed tabs for current role
  const visibleTabs = allowedTabs.map((tabId) => allTabsConfig[tabId]).filter(Boolean);

  return (
    <div className="bg-white border-b border-slate-200 sticky top-16 md:static lg:sticky lg:top-16 z-20 shadow-xs no-print">
      <div className="max-w-[2200px] mx-auto px-2 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollByAmount(-220)}
              aria-label={t('nav.scrollLeft')}
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0 cursor-pointer touch-target"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <div className="relative flex-1 min-w-0">
            {canScrollLeft && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent z-10"
              />
            )}
            {canScrollRight && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent z-10"
              />
            )}

            <nav
              ref={scrollRef}
              role="tablist"
              aria-label={t('navbar.allowedStaffModules')}
              className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto py-1.5 sm:py-2 pr-4 no-scrollbar scroll-smooth"
            >
              {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[44px] md:min-h-[40px] touch-target shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 border-champagne-gold-500/80 text-white shadow-md'
                        : 'bg-transparent border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-champagne-gold-400' : 'text-slate-500'}`} />
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-full font-bold leading-none ${
                          isActive ? 'bg-champagne-gold-500 text-slate-950 font-bold' : tab.badgeColor || 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollByAmount(220)}
              aria-label={t('nav.scrollRight')}
              className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0 cursor-pointer touch-target"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
