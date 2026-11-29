import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useHMS } from '../context/HMSContext';
import { useT } from '../i18n/LanguageContext';
import { tBookingStatus, tBookingSource } from '../i18n/labels';
import { Reservation, BookingStatus } from '../types/hms';
import { getFolioTotals } from '../utils/folio';
import { useHotelNow } from '../context/HotelClockContext';
import { getDepartureStatus } from '../utils/hotelClock';
import { SelectBranchNotice } from './SelectBranchNotice';
import { ResponsiveTable, ResponsiveTableColumn } from './ui/ResponsiveTable';
import { NewReservationModal } from './NewReservationModal';
import { EditReservationModal } from './EditReservationModal';
import { CancelReservationModal } from './CancelReservationModal';
import { ConvertCheckInModal } from './ConvertCheckInModal';
import { ExtendStayModal } from './ExtendStayModal';
import { ShortenStayModal } from './ShortenStayModal';
import { ChangeRoomModal } from './ChangeRoomModal';
import { HoldBookingModal } from './HoldBookingModal';
import { ReinstateNoShowModal } from './ReinstateNoShowModal';
import {
  CalendarCheck2,
  Search,
  User,
  Phone,
  Building,
  Calendar,
  CreditCard,
  Receipt,
  LogOut,
  LogIn,
  PlusCircle,
  MinusCircle,
  Shuffle,
  Clock,
  CheckCircle2,
  AlertCircle,
  BookmarkCheck,
  Bookmark,
  RotateCcw,
  Edit,
  UserX,
  XCircle,
  ArrowRight
} from 'lucide-react';

interface FrontDeskViewProps {
  onOpenCheckIn: () => void;
  onOpenFolio: (resId: string) => void;
  onOpenCheckOut: (resId: string) => void;
}

type ReservationTab =
  | 'all'
  | 'arriving_today'
  | 'departing_today'
  | 'in_house'
  | 'upcoming'
  | 'cancelled';

export const FrontDeskView: React.FC<FrontDeskViewProps> = ({
  onOpenCheckIn,
  onOpenFolio,
  onOpenCheckOut
}) => {
  const { t, formatDate } = useT();
  const hotelNow = useHotelNow();
  const {
    reservations,
    formatMoney,
    businessDate,
    rooms,
    roomTypes,
    currentUser,
    setActiveTab,
    activeBranchId,
    transactions,
    hotelConfig
  } = useHMS();

  // Modals state
  const [showNewReservationModal, setShowNewReservationModal] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [cancellingReservation, setCancellingReservation] = useState<Reservation | null>(null);
  const [cancelIsNoShow, setCancelIsNoShow] = useState(false);
  const [checkInReservation, setCheckInReservation] = useState<Reservation | null>(null);
  const [extendingReservation, setExtendingReservation] = useState<Reservation | null>(null);
  const [shorteningReservation, setShorteningReservation] = useState<Reservation | null>(null);
  const [movingReservation, setMovingReservation] = useState<Reservation | null>(null);
  const [holdingReservation, setHoldingReservation] = useState<Reservation | null>(null);
  const [reinstatingReservation, setReinstatingReservation] = useState<Reservation | null>(null);

  const isManager = currentUser?.role === 'manager' || currentUser?.role === 'owner';
  const canHoldAndReinstate = currentUser?.role === 'front_desk' || currentUser?.role === 'manager' || currentUser?.role === 'owner';

  // Filters state
  const [activeTabFilter, setActiveTabFilter] = useState<ReservationTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [arrivalDateFrom, setArrivalDateFrom] = useState('');
  const [arrivalDateTo, setArrivalDateTo] = useState('');

  // Quick filter chip horizontal scroll fades & active chip reveal
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const tabChipRefs = useRef<Partial<Record<ReservationTab, HTMLButtonElement | null>>>({});
  const [canScrollTabsLeft, setCanScrollTabsLeft] = useState(false);
  const [canScrollTabsRight, setCanScrollTabsRight] = useState(false);

  const updateTabsScrollFades = useCallback(() => {
    const el = tabsScrollRef.current;
    if (!el) return;
    setCanScrollTabsLeft(el.scrollLeft > 2);
    setCanScrollTabsRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateTabsScrollFades();
    const el = tabsScrollRef.current;
    if (!el) return;

    const onScroll = () => updateTabsScrollFades();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateTabsScrollFades);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateTabsScrollFades());
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateTabsScrollFades);
      observer?.disconnect();
    };
  }, [updateTabsScrollFades, activeBranchId, rooms.length]);

  useEffect(() => {
    const btn = tabChipRefs.current[activeTabFilter];
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTabFilter]);

  if (activeBranchId === 'all') {
    return <SelectBranchNotice screenName="Reservations & Front Desk" />;
  }

  const activeRoomTypeIds = new Set(roomTypes.filter((rt) => rt.isActive !== false).map((rt) => rt.id));
  const activeRooms = rooms.filter((r) => r.isActive !== false && activeRoomTypeIds.has(r.roomTypeId));
  const hasRooms = activeRooms.length > 0;

  if (!hasRooms) {
    const isManagerUser = currentUser?.role === 'manager';
    return (
      <div className="space-y-6">
        <div className="bg-slate-900/60 backdrop-blur-2xl rounded-2xl shadow-2xl border border-champagne-gold-500/40 p-10 sm:p-14 text-center text-slate-100 max-w-xl mx-auto my-8 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-champagne-gold-500/20 text-champagne-gold-400 mx-auto flex items-center justify-center border border-champagne-gold-500/30">
            <CalendarCheck2 className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white">{t('frontDesk.noRoomsTitle')}</h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            {roomTypes.length === 0
              ? t('frontDesk.noRoomsDescEmpty')
              : t('frontDesk.noRoomsDesc')}
          </p>

          <div className="pt-2">
            {isManagerUser ? (
              <button
                onClick={() => setActiveTab('settings')}
                className="min-h-[44px] md:min-h-0 px-6 py-2.5 bg-champagne-gold-500 hover:bg-champagne-gold-600 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-lg shadow-champagne-gold-500/20 transition-all hover:scale-[1.02] cursor-pointer"
              >
                {t('frontDesk.configureRooms')}
              </button>
            ) : (
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 text-xs text-slate-300 font-semibold inline-block">
                {t('frontDesk.askManager')}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Filtered reservations
  const filtered = reservations.filter((r) => {
    // 1. Tab filter
    if (activeTabFilter === 'arriving_today') {
      if (r.checkInDate !== businessDate || r.bookingStatus !== 'reserved') return false;
    } else if (activeTabFilter === 'departing_today') {
      if (r.checkOutDate !== businessDate || r.bookingStatus !== 'checked_in') return false;
    } else if (activeTabFilter === 'in_house') {
      if (r.bookingStatus !== 'checked_in') return false;
    } else if (activeTabFilter === 'upcoming') {
      if (r.bookingStatus !== 'reserved' || r.checkInDate <= businessDate) return false;
    } else if (activeTabFilter === 'cancelled') {
      if (r.bookingStatus !== 'cancelled') return false;
    }

    // 2. Search query filter
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = r.guestName.toLowerCase().includes(q);
      const matchCode = r.bookingCode.toLowerCase().includes(q);
      const matchPhone = r.guestPhone.toLowerCase().includes(q);
      const matchRoom = (r.roomNumber || '').toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchPhone && !matchRoom) return false;
    }

    // 3. Arrival date range filter
    if (arrivalDateFrom && r.checkInDate < arrivalDateFrom) return false;
    if (arrivalDateTo && r.checkInDate > arrivalDateTo) return false;

    return true;
  });

  // Calculate live tab counts
  const tabCounts = {
    all: reservations.length,
    arriving_today: reservations.filter((r) => r.checkInDate === businessDate && r.bookingStatus === 'reserved').length,
    departing_today: reservations.filter((r) => r.checkOutDate === businessDate && r.bookingStatus === 'checked_in').length,
    in_house: reservations.filter((r) => r.bookingStatus === 'checked_in').length,
    upcoming: reservations.filter((r) => r.bookingStatus === 'reserved' && r.checkInDate > businessDate).length,
    cancelled: reservations.filter((r) => r.bookingStatus === 'cancelled').length
  };

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'checked_in':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            {tBookingStatus(t, 'checked_in')}
          </span>
        );
      case 'reserved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3 text-blue-600" />
            {tBookingStatus(t, 'reserved')}
          </span>
        );
      case 'checked_out':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <CheckCircle2 className="w-3 h-3 text-slate-500" />
            {tBookingStatus(t, 'checked_out')}
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-600 border border-gray-300">
            <XCircle className="w-3 h-3 text-gray-500" />
            {tBookingStatus(t, 'cancelled')}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/50 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-champagne-gold-500/50 shadow-2xl text-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-champagne-gold-400" />
            {t('frontDesk.title')}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {t('frontDesk.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Dedicated New Reservation Button */}
          <button
            type="button"
            onClick={() => setShowNewReservationModal(true)}
            className="min-h-[44px] md:min-h-0 flex items-center gap-1.5 px-4 py-2.5 bg-champagne-gold-500 hover:bg-champagne-gold-600 text-slate-950 rounded-xl text-xs font-bold shadow-md shadow-champagne-gold-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>{t('frontDesk.newReservation')}</span>
          </button>

          {/* Quick Walk-In Check-In */}
          <button
            type="button"
            onClick={onOpenCheckIn}
            className="min-h-[44px] md:min-h-0 flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition-all hover:scale-[1.02] cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('frontDesk.walkInCheckIn')}</span>
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-slate-900/50 backdrop-blur-2xl p-4 rounded-2xl border border-champagne-gold-500/50 shadow-2xl space-y-4 text-slate-100">
        
        {/* Quick Tabs: Arriving Today, Departing Today, In House, Upcoming, Cancelled, All */}
        <div className="relative">
          {canScrollTabsLeft && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-slate-900 to-transparent z-10 rounded-l-xl"
            />
          )}
          {canScrollTabsRight && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-slate-900 to-transparent z-10 rounded-r-xl"
            />
          )}
          <div
            ref={tabsScrollRef}
            role="tablist"
            aria-label={t('frontDesk.title')}
            className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-4 no-scrollbar text-xs scroll-smooth"
          >
            {(
              [
                { key: 'all', label: t('frontDesk.tabAll'), count: tabCounts.all },
                { key: 'arriving_today', label: t('frontDesk.tabArrivingToday'), count: tabCounts.arriving_today, highlight: 'amber' },
                { key: 'departing_today', label: t('frontDesk.tabDepartingToday'), count: tabCounts.departing_today, highlight: 'indigo' },
                { key: 'in_house', label: t('frontDesk.tabInHouse'), count: tabCounts.in_house, highlight: 'rose' },
                { key: 'upcoming', label: t('frontDesk.tabUpcoming'), count: tabCounts.upcoming, highlight: 'blue' },
                { key: 'cancelled', label: t('frontDesk.tabCancelled'), count: tabCounts.cancelled }
              ] as const
            ).map((tab) => {
              const isSelected = activeTabFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabChipRefs.current[tab.key] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTabFilter(tab.key)}
                  className={`min-h-[36px] touch-target shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-champagne-gold-500 text-slate-950 shadow-md font-black'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono num ${
                      isSelected ? 'bg-slate-950 text-champagne-gold-400' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Date Range Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1 border-t border-slate-800">
          {/* Search Box */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t('frontDesk.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] md:min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] pl-9 pr-4 py-2 text-xs bg-slate-800/90 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-champagne-gold-500 text-white placeholder-slate-400 transition-all"
            />
          </div>

          {/* Arrival Date From */}
          <div className="md:col-span-3 flex items-center gap-2 min-w-0">
            <span className="text-[11px] text-slate-400 font-semibold whitespace-nowrap">{t('frontDesk.from')}</span>
            <input
              type="date"
              value={arrivalDateFrom}
              onChange={(e) => setArrivalDateFrom(e.target.value)}
              className="w-full min-w-0 min-h-[44px] md:min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1.5 text-xs font-mono bg-slate-800/90 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-champagne-gold-500 text-white"
            />
          </div>

          {/* Arrival Date To */}
          <div className="md:col-span-3 flex items-center gap-2 min-w-0">
            <span className="text-[11px] text-slate-400 font-semibold whitespace-nowrap">{t('frontDesk.to')}</span>
            <input
              type="date"
              value={arrivalDateTo}
              onChange={(e) => setArrivalDateTo(e.target.value)}
              className="w-full min-w-0 min-h-[44px] md:min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1.5 text-xs font-mono bg-slate-800/90 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-champagne-gold-500 text-white"
            />
            {(arrivalDateFrom || arrivalDateTo) && (
              <button
                type="button"
                onClick={() => {
                  setArrivalDateFrom('');
                  setArrivalDateTo('');
                }}
                className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors touch-target shrink-0 cursor-pointer"
                title={t('frontDesk.tooltipClearDate')}
                aria-label={t('frontDesk.tooltipClearDate')}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reservations List (ResponsiveTable: Table >= 768px, Cards < 768px) */}
      {(() => {
        const getRowDerived = (res: Reservation) => {
          const isArrivingToday = res.checkInDate === businessDate && res.bookingStatus === 'reserved';
          const isDepartingToday = res.checkOutDate === businessDate && res.bookingStatus === 'checked_in';
          const totals = getFolioTotals(transactions, res.id);
          const totalCharged =
            totals.charges > 0
              ? totals.charges
              : res.bookingStatus === 'cancelled'
              ? res.cancellationFee || 0
              : res.totalAmount;
          const netPayments = totals.netPaid !== 0 || totals.charges > 0 ? totals.netPaid : res.amountPaid;
          const actualBalanceDue = Math.max(0, totals.balance);
          const isCredit = totals.balance < 0;
          const typeObj = roomTypes.find((rt) => rt.id === res.roomTypeId);
          return {
            isArrivingToday,
            isDepartingToday,
            totalCharged,
            netPayments,
            actualBalanceDue,
            isCredit,
            typeObj
          };
        };

        const renderDepartureStateBadge = (res: Reservation) => {
          if (res.bookingStatus !== 'checked_in') return null;
          const depStatus = getDepartureStatus({
            checkOutDate: res.checkOutDate,
            checkOutTime: (res as any).checkOutTime || hotelConfig.checkOutTime || '12:00',
            now: hotelNow,
            reminderMinutes: hotelConfig.checkOutReminderMinutes ?? 30
          });
          if (depStatus.state === 'overdue') {
            return (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                {t('alerts.overdue')}
              </span>
            );
          }
          if (depStatus.state === 'due') {
            return (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                {t('alerts.due')}
              </span>
            );
          }
          if (depStatus.state === 'reminder') {
            return (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                {t('alerts.countdown', { minutes: depStatus.minutesLeft })}
              </span>
            );
          }
          return null;
        };

        const renderActionButtons = (res: Reservation, isArrivingToday: boolean, isCard: boolean) => {
          const btnBase = isCard ? 'w-full min-h-[44px] justify-center px-3 py-2 text-xs' : 'px-2 py-1 text-xs';
          const primaryBtnBase = isCard ? 'w-full min-h-[44px] justify-center px-3 py-2 text-xs' : 'px-2.5 py-1 text-xs';

          return (
            <>
              {res.bookingStatus === 'reserved' && (
                <button
                  type="button"
                  onClick={() => setCheckInReservation(res)}
                  className={`${primaryBtnBase} font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer`}
                  title={t('frontDesk.tooltipCheckIn')}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('frontDesk.checkIn')}</span>
                </button>
              )}

              {res.bookingStatus === 'reserved' && canHoldAndReinstate && (
                <button
                  type="button"
                  onClick={() => setHoldingReservation(res)}
                  className={`${btnBase} font-semibold bg-white hover:bg-purple-50 border border-slate-300 hover:border-purple-300 text-purple-700 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                  title={res.holdUntil ? t('hold.title') : t('frontDesk.holdBtn')}
                >
                  <Bookmark className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>{t('frontDesk.holdBtn')}</span>
                </button>
              )}

              {res.bookingStatus === 'reserved' && (
                <button
                  type="button"
                  onClick={() => setEditingReservation(res)}
                  className={`${btnBase} font-semibold bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                  title={t('frontDesk.tooltipEdit')}
                >
                  <Edit className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{t('frontDesk.edit')}</span>
                </button>
              )}

              {res.bookingStatus === 'reserved' ? (
                <button
                  type="button"
                  onClick={() => {
                    setCancelIsNoShow(isArrivingToday);
                    setCancellingReservation(res);
                  }}
                  className={`${btnBase} font-semibold bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-rose-700 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                  title={t('frontDesk.tooltipCancel')}
                >
                  <UserX className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>{t('frontDesk.cancel')}</span>
                </button>
              ) : res.bookingStatus === 'checked_in' && !isCard ? (
                <span
                  className="px-2 py-1 text-[10px] text-slate-500 font-medium italic border border-dashed border-slate-200 rounded-lg bg-slate-50 flex items-center whitespace-nowrap"
                  title={t('frontDesk.tooltipCannotCancel')}
                >
                  {t('frontDesk.useCheckOut')}
                </span>
              ) : null}

              {res.bookingStatus === 'cancelled' && res.autoNoShow && canHoldAndReinstate && (
                <button
                  type="button"
                  onClick={() => setReinstatingReservation(res)}
                  className={`${primaryBtnBase} font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                  title={t('frontDesk.reinstateBtn')}
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('frontDesk.reinstateBtn')}</span>
                </button>
              )}

              {res.bookingStatus === 'checked_in' && (
                <>
                  <button
                    type="button"
                    onClick={() => setExtendingReservation(res)}
                    className={`${btnBase} font-semibold bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-300 text-emerald-800 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                    title={t('frontDesk.tooltipExtendStay')}
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{t('frontDesk.extendStay')}</span>
                  </button>

                  {isManager && (
                    <button
                      type="button"
                      onClick={() => setShorteningReservation(res)}
                      className={`${btnBase} font-semibold bg-white hover:bg-amber-50 border border-slate-300 hover:border-amber-300 text-amber-800 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                      title={t('frontDesk.tooltipShortenStay')}
                    >
                      <MinusCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{t('frontDesk.shortenStay')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMovingReservation(res)}
                    className={`${btnBase} font-semibold bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 text-blue-800 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                    title={t('frontDesk.tooltipChangeRoom')}
                  >
                    <Shuffle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{t('frontDesk.changeRoom')}</span>
                  </button>
                </>
              )}

              {res.bookingStatus === 'checked_in' && (
                <button
                  type="button"
                  onClick={() => onOpenCheckOut(res.id)}
                  className={`${primaryBtnBase} font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                  title={t('frontDesk.tooltipCheckOut')}
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('frontDesk.checkOut')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenFolio(res.id)}
                className={`${primaryBtnBase} font-semibold bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer`}
                title={t('frontDesk.tooltipFolio')}
              >
                <Receipt className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{t('frontDesk.folio')}</span>
              </button>
            </>
          );
        };

        const columns: ResponsiveTableColumn<Reservation>[] = [
          {
            key: 'bookingCode',
            header: t('frontDesk.colBookingCode'),
            render: (res) => (
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono font-bold text-slate-900 num">{res.bookingCode}</span>
                  {res.rateType === 'non_refundable' && (
                    <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.5 rounded border border-rose-200">
                      {t('frontDesk.nonRefundable')}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 capitalize flex items-center gap-1 mt-0.5">
                  <span className="font-semibold">{tBookingSource(t, res.source)}</span>
                </div>
              </div>
            )
          },
          {
            key: 'guestDetails',
            header: t('frontDesk.colGuestDetails'),
            render: (res) => (
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{res.guestName}</span>
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5 flex items-center gap-1 num">
                  <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{res.guestPhone}</span>
                </div>
              </div>
            )
          },
          {
            key: 'roomCategory',
            header: t('frontDesk.colRoomCategory'),
            render: (res) => {
              const typeObj = roomTypes.find((rt) => rt.id === res.roomTypeId);
              return res.roomId ? (
                <div>
                  <span className="font-mono font-bold text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 num">
                    #{res.roomNumber}
                  </span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    {typeObj?.name || 'Standard'}
                  </span>
                </div>
              ) : (
                <div>
                  <span className="font-semibold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {t('frontDesk.holdCategory', { category: typeObj?.name || 'Category' })}
                  </span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    {t('frontDesk.roomUnassigned')}
                  </span>
                </div>
              );
            }
          },
          {
            key: 'datesDuration',
            header: t('frontDesk.colDatesDuration'),
            render: (res) => {
              const { isArrivingToday, isDepartingToday } = getRowDerived(res);
              return (
                <div>
                  <div className="flex items-center gap-1 text-slate-800 font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono num">{formatDate(res.checkInDate)}</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="font-mono num">{formatDate(res.checkOutDate)}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono num">
                    {t('frontDesk.nightsAdults', { nights: res.totalNights, adults: res.adults })}
                  </div>
                  {isArrivingToday && (
                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                        {t('frontDesk.arrivingToday')}
                      </span>
                      {res.holdUntil ? (
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800 border border-purple-300"
                          title={res.holdUntil.reason || undefined}
                        >
                          <Bookmark className="w-3 h-3 text-purple-600" />
                          {t('frontDesk.heldUntil', {
                            date: formatDate(res.holdUntil.date),
                            time: res.holdUntil.time
                          })}
                        </span>
                      ) : (
                        hotelConfig.autoNoShow?.enabled && (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-300"
                            title={t('profile.autoNoShowNote')}
                          >
                            <Clock className="w-3 h-3 text-slate-500" />
                            {(hotelConfig.autoNoShow.afterDays ?? 0) > 0
                              ? t('frontDesk.autoNoShowDays', {
                                  days: hotelConfig.autoNoShow.afterDays,
                                  time: hotelConfig.autoNoShow.cutoffTime || '23:59'
                                })
                              : t('frontDesk.autoNoShowAt', {
                                  time: hotelConfig.autoNoShow.cutoffTime || '23:59'
                                })}
                          </span>
                        )
                      )}
                    </div>
                  )}
                  {isDepartingToday && (
                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                        {t('frontDesk.departingToday')}
                      </span>
                      {renderDepartureStateBadge(res)}
                    </div>
                  )}
                </div>
              );
            }
          },
          {
            key: 'totalStay',
            header: t('frontDesk.colTotalStay'),
            className: 'font-mono font-bold text-slate-900 num',
            render: (res) => <span className="num">{formatMoney(res.totalAmount)}</span>
          },
          {
            key: 'paidBalance',
            header: t('frontDesk.colPaidBalance'),
            render: (res) => {
              const { totalCharged, netPayments, actualBalanceDue, isCredit } = getRowDerived(res);
              return (
                <div>
                  <div className="font-mono text-xs text-emerald-700 font-semibold num">
                    {t('frontDesk.paid', { amount: formatMoney(netPayments) })}
                  </div>
                  <div className="mt-0.5">
                    {isCredit ? (
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 num">
                        {t('frontDesk.credit', { amount: formatMoney(netPayments - totalCharged) })}
                      </span>
                    ) : actualBalanceDue > 0 ? (
                      <span className="text-[11px] font-mono font-bold text-rose-600 num">
                        {t('frontDesk.due', { amount: formatMoney(actualBalanceDue) })}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        {t('frontDesk.settled')}
                      </span>
                    )}
                  </div>
                </div>
              );
            }
          },
          {
            key: 'status',
            header: t('frontDesk.colStatus'),
            render: (res) => (
              <div className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {getStatusBadge(res.bookingStatus)}
                  {res.bookingStatus === 'cancelled' && res.autoNoShow && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      {t('frontDesk.autoNoShowBadge')}
                    </span>
                  )}
                </div>
                {res.bookingStatus === 'cancelled' && res.cancellationReason && (
                  <div className="text-[10px] text-slate-500 italic mt-0.5 max-w-[140px] truncate" title={res.cancellationReason}>
                    "{res.cancellationReason}"
                  </div>
                )}
              </div>
            )
          },
          {
            key: 'actions',
            header: t('frontDesk.colActions'),
            className: 'text-right',
            render: (res) => {
              const { isArrivingToday } = getRowDerived(res);
              return (
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                  {renderActionButtons(res, isArrivingToday, false)}
                </div>
              );
            }
          }
        ];

        const emptyState = (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-10 text-center text-slate-500 text-xs space-y-2">
            <CalendarCheck2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-semibold text-slate-600">{t('frontDesk.noBookingsFound')}</p>
            <p className="text-[11px] text-slate-400">{t('frontDesk.noBookingsSub')}</p>
          </div>
        );

        return (
          <ResponsiveTable<Reservation>
            columns={columns}
            rows={filtered}
            rowKey={(res) => res.id}
            emptyState={emptyState}
            className="md:rounded-2xl md:border-slate-200 md:shadow-md"
            renderCard={(res) => {
              const {
                isArrivingToday,
                isDepartingToday,
                totalCharged,
                netPayments,
                actualBalanceDue,
                isCredit,
                typeObj
              } = getRowDerived(res);

              return (
                <article className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3 text-slate-900">
                  {/* Card Header: Booking Code & Status Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-sm text-slate-900 num">{res.bookingCode}</span>
                        {res.rateType === 'non_refundable' && (
                          <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.5 rounded border border-rose-200">
                            {t('frontDesk.nonRefundable')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 capitalize mt-0.5 font-medium">
                        {tBookingSource(t, res.source)}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {getStatusBadge(res.bookingStatus)}
                      {res.bookingStatus === 'cancelled' && res.autoNoShow && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          {t('frontDesk.autoNoShowBadge')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Guest Name & Phone */}
                  <div className="flex flex-col gap-1 border-t border-slate-100 pt-2.5">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{res.guestName}</span>
                    </div>
                    <div className="text-xs font-mono text-slate-500 flex items-center gap-1.5 num">
                      <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{res.guestPhone}</span>
                    </div>
                  </div>

                  {/* Room & Dates */}
                  <div className="grid grid-cols-1 gap-2 bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {res.roomId ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 num">
                            #{res.roomNumber}
                          </span>
                          <span className="text-slate-600 font-medium">{typeObj?.name || 'Standard'}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {t('frontDesk.holdCategory', { category: typeObj?.name || 'Category' })}
                          </span>
                          <span className="text-[11px] text-slate-500">{t('frontDesk.roomUnassigned')}</span>
                        </div>
                      )}
                      <span className="font-mono text-[11px] text-slate-600 num">
                        {t('frontDesk.nightsAdults', { nights: res.totalNights, adults: res.adults })}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-800 font-semibold flex-wrap">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono num">{formatDate(res.checkInDate)}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="font-mono num">{formatDate(res.checkOutDate)}</span>
                    </div>

                    {isArrivingToday && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          {t('frontDesk.arrivingToday')}
                        </span>
                        {res.holdUntil && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800 border border-purple-300">
                            <Bookmark className="w-3 h-3 text-purple-600" />
                            {t('frontDesk.heldUntil', {
                              date: formatDate(res.holdUntil.date),
                              time: res.holdUntil.time
                            })}
                          </span>
                        )}
                      </div>
                    )}

                    {isDepartingToday && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                          {t('frontDesk.departingToday')}
                        </span>
                        {renderDepartureStateBadge(res)}
                      </div>
                    )}
                  </div>

                  {/* Financial Summary: Total / Paid / Balance Due */}
                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <div className="text-[11px] text-slate-500 font-medium">{t('frontDesk.totalLabel')}</div>
                      <div className="font-mono font-bold text-slate-900 mt-0.5 num">
                        {formatMoney(res.totalAmount)}
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <div className="font-mono text-emerald-700 font-semibold num">
                        {t('frontDesk.paid', { amount: formatMoney(netPayments) })}
                      </div>
                      <div className="mt-0.5">
                        {isCredit ? (
                          <span className="text-[11px] font-bold text-blue-700 num">
                            {t('frontDesk.credit', { amount: formatMoney(netPayments - totalCharged) })}
                          </span>
                        ) : actualBalanceDue > 0 ? (
                          <span className="text-[11px] font-mono font-bold text-rose-600 num">
                            {t('frontDesk.due', { amount: formatMoney(actualBalanceDue) })}
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-emerald-600">
                            {t('frontDesk.settled')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {res.bookingStatus === 'cancelled' && res.cancellationReason && (
                    <div className="text-xs text-slate-500 italic">
                      "{res.cancellationReason}"
                    </div>
                  )}

                  {/* Row Actions at Bottom as Full-Width 44px Buttons */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                    {renderActionButtons(res, isArrivingToday, true)}
                  </div>
                </article>
              );
            }}
          />
        );
      })()}

      {/* Modals */}
      {showNewReservationModal && (
        <NewReservationModal
          onClose={() => setShowNewReservationModal(false)}
        />
      )}

      {editingReservation && (
        <EditReservationModal
          reservation={editingReservation}
          onClose={() => setEditingReservation(null)}
        />
      )}

      {cancellingReservation && (
        <CancelReservationModal
          reservation={cancellingReservation}
          onClose={() => setCancellingReservation(null)}
        />
      )}

      {checkInReservation && (
        <ConvertCheckInModal
          reservation={checkInReservation}
          onClose={() => setCheckInReservation(null)}
        />
      )}

      {extendingReservation && (
        <ExtendStayModal
          reservation={extendingReservation}
          onClose={() => setExtendingReservation(null)}
        />
      )}

      {shorteningReservation && (
        <ShortenStayModal
          reservation={shorteningReservation}
          onClose={() => setShorteningReservation(null)}
        />
      )}

      {movingReservation && (
        <ChangeRoomModal
          reservation={movingReservation}
          onClose={() => setMovingReservation(null)}
        />
      )}

      {holdingReservation && (
        <HoldBookingModal
          reservation={holdingReservation}
          onClose={() => setHoldingReservation(null)}
        />
      )}

      {reinstatingReservation && (
        <ReinstateNoShowModal
          reservation={reinstatingReservation}
          onClose={() => setReinstatingReservation(null)}
        />
      )}
    </div>
  );
};
