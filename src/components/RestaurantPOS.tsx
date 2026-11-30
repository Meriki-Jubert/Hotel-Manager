import React, { useEffect, useState } from 'react';
import { useHMS } from '../context/HMSContext';
import { createMenuPlaceholderSvg } from '../utils/placeholders';
import { useT } from '../i18n/LanguageContext';
import { tPaymentMethod } from '../i18n/labels';
import {
  PosItem,
  PosOptionGroup,
  PosOptionSelection,
  PosOrder,
  PosServiceType,
  PaymentMethod
} from '../types/hms';
import { getStockLevels, StockLevelRow } from '../utils/stock';
import {
  buildCartLineKey,
  computeGroupPricing,
  getItemOptionGroups,
  normalizeOptionSelections,
  resolveOrderLineOptions
} from '../utils/posOptions';
import { SelectBranchNotice } from './SelectBranchNotice';
import { PosReceiptModal } from './PosReceiptModal';
import {
  UtensilsCrossed,
  Plus,
  Minus,
  Building,
  CheckCircle2,
  Search,
  CreditCard,
  ShoppingBag,
  X,
  Receipt,
  History,
  Ban,
  AlertTriangle,
  MessageSquare
} from 'lucide-react';

interface CartEntry {
  lineKey: string;
  item: PosItem;
  quantity: number;
  selectedOptions: PosOptionSelection[];
  note?: string;
}

interface OptionPickerState {
  item: PosItem;
  editingLineKey: string | null;
  selectedOptions: PosOptionSelection[];
  note: string;
}

export const RestaurantPOS: React.FC = () => {
  const { t } = useT();
  const {
    posItems,
    posOptionGroups,
    posOrders,
    stockMovements,
    rooms,
    roomTypes,
    reservations,
    processPosOrder,
    voidPosOrder,
    formatMoney,
    showNotification,
    activeBranchId,
    currentUser,
    canVoidTransactions,
    setActiveTab
  } = useHMS();

  if (activeBranchId === 'all') {
    return <SelectBranchNotice screenName={t('pos.screenName')} />;
  }

  const isManager = currentUser?.role === 'manager' || currentUser?.role === 'owner';

  const [posView, setPosView] = useState<'menu' | 'history'>('menu');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [pickerState, setPickerState] = useState<OptionPickerState | null>(null);
  const [editingNoteLineKey, setEditingNoteLineKey] = useState<string | null>(null);
  const [inlineNoteDraft, setInlineNoteDraft] = useState('');

  // Service type & checkout destination
  const [checkoutMode, setCheckoutMode] = useState<'room' | 'direct'>('room');
  const [serviceType, setServiceType] = useState<PosServiceType>('room_service');
  const [tableNumber, setTableNumber] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [directPaymentMethod, setDirectPaymentMethod] = useState<PaymentMethod>('momo');

  // Order history & receipts
  const [historyFilter, setHistoryFilter] = useState<'all' | 'direct' | 'room'>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<PosOrder | null>(null);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<PosOrder | null>(null);
  const [voidingOrder, setVoidingOrder] = useState<PosOrder | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState<string | null>(null);

  useEffect(() => {
    if (!pickerState && !voidingOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pickerState) setPickerState(null);
        if (voidingOrder) {
          setVoidingOrder(null);
          setVoidError(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickerState, voidingOrder]);

  // Occupied rooms available to receive room charge (only active rooms whose category is active)
  const activeRoomTypeIds = new Set(roomTypes.filter((rt) => rt.isActive !== false).map((rt) => rt.id));
  const occupiedRooms = rooms.filter(
    (r) => r.isActive !== false && activeRoomTypeIds.has(r.roomTypeId) && r.status === 'occupied' && r.currentReservationId
  );
  const activeSelectedRoomId = selectedRoomId || (occupiedRooms.length > 0 ? occupiedRooms[0].id : '');

  const categories = ['All', 'Meals', 'Beverages', 'Breakfast', 'Snacks', 'Laundry', 'Room Amenities'];
  const categoryKeys: Record<string, string> = {
    'All': 'pos.cat.all',
    'Meals': 'pos.cat.meals',
    'Beverages': 'pos.cat.beverages',
    'Breakfast': 'pos.cat.breakfast',
    'Snacks': 'pos.cat.snacks',
    'Laundry': 'pos.cat.laundry',
    'Room Amenities': 'pos.cat.roomAmenities'
  };

  const activePosItems = posItems.filter((item) => item.isActive !== false);
  const itemById = new Map(posItems.map((i) => [i.id, i]));
  const stockRows = getStockLevels(posItems, stockMovements, activeBranchId);
  const stockById = new Map<string, StockLevelRow>(stockRows.map((r) => [r.itemId, r]));

  const filteredItems = activePosItems.filter((item) => {
    if (activeCategory !== 'All' && item.category !== activeCategory) return false;
    if (searchQuery.trim() !== '') {
      if (!item.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    }
    return true;
  });

  // Total tracked stock demand for any itemId across all cart entries (dishes + linked options)
  const getCartDemandForItem = (targetItemId: string, excludeLineKey?: string): number => {
    let total = 0;
    for (const entry of cart) {
      if (entry.lineKey === excludeLineKey) continue;
      if (entry.item.trackStock && entry.item.id === targetItemId) {
        total += entry.quantity;
      }
      const attached = getItemOptionGroups(entry.item, posOptionGroups);
      for (const g of attached) {
        for (const o of g.options) {
          if (o.linkedItemId === targetItemId) {
            const sel = entry.selectedOptions.find((s) => s.optionId === o.id);
            if (sel && sel.qty > 0) {
              total += entry.quantity * sel.qty * (o.stockPerUnit ?? 1);
            }
          }
        }
      }
    }
    return total;
  };

  const checkLineStockHeadroom = (
    item: PosItem,
    selectedOptions: PosOptionSelection[],
    lineQty: number,
    excludeLineKey?: string
  ): { ok: true } | { ok: false; itemName: string; available: number } => {
    const neededByItem = new Map<string, number>();
    if (item.trackStock) {
      neededByItem.set(item.id, (neededByItem.get(item.id) || 0) + lineQty);
    }
    const attached = getItemOptionGroups(item, posOptionGroups);
    for (const g of attached) {
      for (const o of g.options) {
        if (!o.linkedItemId) continue;
        const linkedItem = itemById.get(o.linkedItemId);
        if (!linkedItem?.trackStock) continue;
        const sel = selectedOptions.find((s) => s.optionId === o.id);
        if (sel && sel.qty > 0) {
          const addUnits = lineQty * sel.qty * (o.stockPerUnit ?? 1);
          neededByItem.set(linkedItem.id, (neededByItem.get(linkedItem.id) || 0) + addUnits);
        }
      }
    }

    for (const [reqItemId, reqQty] of neededByItem.entries()) {
      const availableQty = stockById.get(reqItemId)?.level ?? 0;
      const usedElsewhere = getCartDemandForItem(reqItemId, excludeLineKey);
      if (usedElsewhere + reqQty > availableQty) {
        const reqItem = itemById.get(reqItemId);
        return {
          ok: false,
          itemName: reqItem?.name || item.name,
          available: Math.max(0, availableQty - usedElsewhere)
        };
      }
    }
    return { ok: true };
  };

  const upsertCartLine = (
    item: PosItem,
    selectedOptions: PosOptionSelection[],
    note: string = '',
    editingLineKey: string | null = null
  ) => {
    const stockRow = stockById.get(item.id);
    const isTracked = Boolean(item.trackStock);
    const availableQty = stockRow ? stockRow.level : 0;

    if (item.available === false || (isTracked && availableQty <= 0)) {
      showNotification(t('pos.outOfStockNotify', { name: item.name }), 'warning');
      return;
    }

    const normalizedOpts = normalizeOptionSelections(selectedOptions);
    const trimmedNote = note.trim() || undefined;
    const targetLineKey = buildCartLineKey(item.id, normalizedOpts, trimmedNote);

    if (editingLineKey) {
      const existingEdited = cart.find((c) => c.lineKey === editingLineKey);
      const qtyToKeep = existingEdited ? existingEdited.quantity : 1;
      const stockOk = checkLineStockHeadroom(item, normalizedOpts, qtyToKeep, editingLineKey);
      if (!stockOk.ok) {
        showNotification(
          t('pos.onlyAvailableNotify', { available: stockOk.available, name: stockOk.itemName }),
          'warning'
        );
        return;
      }

      setCart((prev) => {
        const edited = prev.find((c) => c.lineKey === editingLineKey);
        if (!edited) return prev;
        if (targetLineKey === editingLineKey) {
          return prev.map((c) =>
            c.lineKey === editingLineKey
              ? { ...c, selectedOptions: normalizedOpts, note: trimmedNote }
              : c
          );
        }
        const mergeTarget = prev.find((c) => c.lineKey === targetLineKey);
        if (mergeTarget) {
          return prev
            .filter((c) => c.lineKey !== editingLineKey)
            .map((c) =>
              c.lineKey === targetLineKey
                ? { ...c, quantity: c.quantity + edited.quantity }
                : c
            );
        }
        return prev.map((c) =>
          c.lineKey === editingLineKey
            ? { ...c, lineKey: targetLineKey, selectedOptions: normalizedOpts, note: trimmedNote }
            : c
        );
      });
      return;
    }

    const stockOk = checkLineStockHeadroom(item, normalizedOpts, 1);
    if (!stockOk.ok) {
      showNotification(
        t('pos.onlyAvailableNotify', { available: stockOk.available, name: stockOk.itemName }),
        'warning'
      );
      return;
    }

    setCart((prev) => {
      const found = prev.find((i) => i.lineKey === targetLineKey);
      if (found) {
        return prev.map((i) =>
          i.lineKey === targetLineKey ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          lineKey: targetLineKey,
          item,
          quantity: 1,
          selectedOptions: normalizedOpts,
          ...(trimmedNote ? { note: trimmedNote } : {})
        }
      ];
    });
  };

  const handleCatalogClick = (item: PosItem) => {
    const stockRow = stockById.get(item.id);
    const isTracked = Boolean(item.trackStock);
    const availableQty = stockRow ? stockRow.level : 0;

    if (item.available === false || (isTracked && availableQty <= 0)) {
      showNotification(t('pos.outOfStockNotify', { name: item.name }), 'warning');
      return;
    }

    const usedDishQty = getCartDemandForItem(item.id);
    if (isTracked && usedDishQty + 1 > availableQty) {
      showNotification(
        t('pos.onlyAvailableNotify', { available: availableQty, name: item.name }),
        'warning'
      );
      return;
    }

    const attachedGroups = getItemOptionGroups(item, posOptionGroups);
    if (attachedGroups.length === 0) {
      upsertCartLine(item, [], '', null);
      return;
    }

    setPickerState({
      item,
      editingLineKey: null,
      selectedOptions: [],
      note: ''
    });
  };

  const updateQuantity = (lineKey: string, delta: number) => {
    if (typeof delta !== 'number' || isNaN(delta) || !Number.isInteger(delta)) {
      showNotification(t('err.pos.invalidQuantity'), 'warning');
      return;
    }

    const currentEntry = cart.find((c) => c.lineKey === lineKey);
    if (!currentEntry) return;
    const newQty = currentEntry.quantity + delta;
    if (!Number.isInteger(newQty) || newQty < 0) {
      showNotification(t('err.pos.invalidQuantity'), 'warning');
      return;
    }

    if (delta > 0) {
      const stockOk = checkLineStockHeadroom(
        currentEntry.item,
        currentEntry.selectedOptions,
        newQty,
        lineKey
      );
      if (!stockOk.ok) {
        showNotification(
          t('pos.onlyAvailableNotify', {
            available: stockOk.available + currentEntry.quantity,
            name: stockOk.itemName
          }),
          'warning'
        );
        return;
      }
    }

    setCart((prev) =>
      prev
        .map((i) => {
          if (i.lineKey === lineKey) {
            const nextQty = i.quantity + delta;
            return nextQty > 0 ? { ...i, quantity: nextQty } : null;
          }
          return i;
        })
        .filter(Boolean) as CartEntry[]
    );
  };

  const saveInlineNote = (lineKey: string) => {
    const entry = cart.find((c) => c.lineKey === lineKey);
    if (entry) {
      upsertCartLine(entry.item, entry.selectedOptions, inlineNoteDraft, lineKey);
    }
    setEditingNoteLineKey(null);
    setInlineNoteDraft('');
  };

  const clearCart = () => setCart([]);

  const resolvedCartEntries = cart.map((entry) => {
    const resolved = resolveOrderLineOptions(
      entry.item,
      entry.selectedOptions,
      posOptionGroups,
      entry.quantity,
      entry.note
    );
    const unitPrice = resolved.ok ? resolved.unitPrice : entry.item.price;
    const selectedLabels = resolved.ok
      ? resolved.selectedOptions.map((o) => (o.qty > 1 ? `${o.qty}x ${o.name}` : o.name))
      : [];
    const attachedGroups = getItemOptionGroups(entry.item, posOptionGroups);
    return { entry, unitPrice, selectedLabels, attachedGroups };
  });

  const subtotal = resolvedCartEntries.reduce(
    (s, r) => s + r.unitPrice * r.entry.quantity,
    0
  );

  const handleCheckoutModeChange = (mode: 'room' | 'direct') => {
    setCheckoutMode(mode);
    if (mode === 'room') {
      setServiceType('room_service');
    } else if (serviceType === 'room_service') {
      setServiceType('dine_in');
    }
  };

  const handleProcessOrder = () => {
    if (cart.length === 0) return;

    const hasInvalidQty = cart.some(
      (entry) =>
        typeof entry.quantity !== 'number' ||
        isNaN(entry.quantity) ||
        !Number.isInteger(entry.quantity) ||
        entry.quantity <= 0
    );
    if (hasInvalidQty) {
      showNotification(t('err.pos.invalidQuantity'), 'warning');
      return;
    }

    let reservationId: string | undefined;
    if (checkoutMode === 'room') {
      const targetRoom = rooms.find((r) => r.id === activeSelectedRoomId);
      if (!targetRoom || !targetRoom.currentReservationId) {
        showNotification(t('pos.selectOccupiedRoom'), 'warning');
        return;
      }
      const targetRes = reservations.find((r) => r.id === targetRoom.currentReservationId);
      if (!targetRes) {
        showNotification(t('pos.selectOccupiedRoom'), 'warning');
        return;
      }
      reservationId = targetRes.id;
    }

    const res = processPosOrder({
      lines: cart.map((entry) => ({
        itemId: entry.item.id,
        qty: entry.quantity,
        selectedOptions: entry.selectedOptions,
        ...(entry.note ? { note: entry.note } : {})
      })),
      mode: checkoutMode,
      serviceType,
      ...(serviceType === 'dine_in' && tableNumber.trim()
        ? { tableNumber: tableNumber.trim() }
        : {}),
      reservationId,
      paymentMethod: checkoutMode === 'direct' ? directPaymentMethod : undefined,
      branchId: activeBranchId
    });

    if (res.success) {
      clearCart();
      setTableNumber('');
      if (res.order) {
        setLastCompletedOrder(res.order);
      }
    }
  };

  // Option picker helpers
  const pickerGroups: PosOptionGroup[] = pickerState
    ? getItemOptionGroups(pickerState.item, posOptionGroups)
    : [];

  const getPickerOptionQty = (optionId: string): number =>
    pickerState?.selectedOptions.find((s) => s.optionId === optionId)?.qty || 0;

  const setPickerOptionQty = (group: PosOptionGroup, optionId: string, nextQty: number) => {
    if (!pickerState) return;
    const targetOption = group.options.find((o) => o.id === optionId);
    if (!targetOption || !targetOption.available) return;

    const plateQty = pickerState.editingLineKey
      ? cart.find((c) => c.lineKey === pickerState.editingLineKey)?.quantity || 1
      : 1;

    setPickerState((prev) => {
      if (!prev) return null;
      const groupOptionIds = new Set(group.options.map((o) => o.id));
      let clamped = Math.max(0, Math.floor(nextQty));
      if (!group.allowQuantity && clamped > 1) clamped = 1;
      if (group.allowQuantity && targetOption.maxQty && clamped > targetOption.maxQty) {
        clamped = targetOption.maxQty;
      }

      if (group.maxTotalQty) {
        const otherGroupUnits = prev.selectedOptions
          .filter((s) => s.optionId !== optionId && groupOptionIds.has(s.optionId))
          .reduce((sum, s) => sum + s.qty, 0);
        const maxAllowedForChoice = Math.max(0, group.maxTotalQty - otherGroupUnits);
        if (clamped > maxAllowedForChoice) clamped = maxAllowedForChoice;
      }

      // Enforce linked stock headroom when incrementing
      if (targetOption.linkedItemId) {
        const linkedItem = itemById.get(targetOption.linkedItemId);
        if (linkedItem?.trackStock) {
          const available = stockById.get(linkedItem.id)?.level ?? 0;
          const usedElsewhere = getCartDemandForItem(
            linkedItem.id,
            prev.editingLineKey || undefined
          );
          const perUnit = targetOption.stockPerUnit ?? 1;
          const maxUnits = Math.floor(Math.max(0, available - usedElsewhere) / (plateQty * perUnit));
          if (clamped > maxUnits) clamped = maxUnits;
        }
      }

      let nextList: PosOptionSelection[];
      if (group.selectionMode === 'single') {
        const withoutGroup = prev.selectedOptions.filter((s) => !groupOptionIds.has(s.optionId));
        nextList = clamped > 0 ? [...withoutGroup, { optionId, qty: clamped }] : withoutGroup;
      } else {
        const withoutOption = prev.selectedOptions.filter((s) => s.optionId !== optionId);
        nextList = clamped > 0 ? [...withoutOption, { optionId, qty: clamped }] : withoutOption;
      }

      return { ...prev, selectedOptions: normalizeOptionSelections(nextList) };
    });
  };

  const togglePickerOption = (group: PosOptionGroup, optionId: string) => {
    const current = getPickerOptionQty(optionId);
    if (group.selectionMode === 'single') {
      if (!group.required && current > 0) {
        setPickerOptionQty(group, optionId, 0);
      } else {
        setPickerOptionQty(group, optionId, Math.max(1, current));
      }
      return;
    }
    setPickerOptionQty(group, optionId, current > 0 ? 0 : 1);
  };

  const pickerResolved = pickerState
    ? resolveOrderLineOptions(
        pickerState.item,
        pickerState.selectedOptions,
        posOptionGroups,
        1,
        pickerState.note
      )
    : null;

  const pickerLiveBreakdownByGroup = new Map(
    pickerGroups.map((g) => {
      const entries = g.options
        .map((o) => {
          const q = getPickerOptionQty(o.id);
          return q > 0 && o.available ? { option: o, qty: q } : null;
        })
        .filter(Boolean) as Array<{ option: (typeof g.options)[number]; qty: number }>;
      return [g.id, computeGroupPricing(g, entries)];
    })
  );

  const pickerUnitTotal = pickerState
    ? pickerResolved?.ok
      ? pickerResolved.unitPrice
      : pickerState.item.price +
        Array.from(pickerLiveBreakdownByGroup.values()).reduce((s, b) => s + b.groupTotal, 0)
    : 0;

  // Order history derived data
  const completedOrders = posOrders.filter((o) => o.status === 'completed');
  const directSalesTotal = completedOrders
    .filter((o) => o.mode === 'direct')
    .reduce((s, o) => s + o.subtotal, 0);
  const roomChargesTotal = completedOrders
    .filter((o) => o.mode === 'room')
    .reduce((s, o) => s + o.subtotal, 0);

  const filteredOrders = posOrders.filter((order) => {
    if (historyFilter === 'direct' && order.mode !== 'direct') return false;
    if (historyFilter === 'room' && order.mode !== 'room') return false;
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase().trim();
      const matchOrder = order.orderNumber.toLowerCase().includes(q);
      const matchGuest = (order.guestName || '').toLowerCase().includes(q);
      const matchRoom = (order.roomNumber || '').toLowerCase().includes(q);
      const matchTable = (order.tableNumber || '').toLowerCase().includes(q);
      const matchLine = order.lines.some((l) => l.itemName.toLowerCase().includes(q));
      if (!matchOrder && !matchGuest && !matchRoom && !matchTable && !matchLine) return false;
    }
    return true;
  });

  const handleConfirmVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidingOrder) return;
    setVoidError(null);
    const res = voidPosOrder(voidingOrder.id, voidReason);
    if (!res.success) {
      setVoidError(res.key ? t(res.key, res.vars) : t('err.pos.voidReasonMin'));
      return;
    }
    setVoidingOrder(null);
    setVoidReason('');
  };

  return (
    <div className="space-y-4">
      {/* Top POS Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setPosView('menu')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              posView === 'menu'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>{t('pos.tabMenu')}</span>
          </button>
          <button
            type="button"
            onClick={() => setPosView('history')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              posView === 'history'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>
              {t('pos.tabHistory')} ({posOrders.length})
            </span>
          </button>
        </div>

        {lastCompletedOrder && (
          <button
            type="button"
            onClick={() => setReceiptOrder(lastCompletedOrder)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Receipt className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {t('pos.history.receiptBtn')} · {lastCompletedOrder.orderNumber}
            </span>
          </button>
        )}
      </div>

      {posView === 'menu' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 2xl:[grid-template-columns:minmax(0,1fr)_420px] gap-6">
          {/* Menu Catalog (Left cols) */}
          <div className="lg:col-span-2 2xl:col-span-1 min-w-0 space-y-4">
            {/* Search & Categories */}
            <div className="bg-slate-900/50 backdrop-blur-2xl p-4 rounded-2xl border border-champagne-gold-500/50 shadow-2xl space-y-3 text-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t('pos.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-900"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t(categoryKeys[cat] || 'pos.cat.all')}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Grid or Empty State */}
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <UtensilsCrossed className="w-7 h-7" />
                </div>

                {activePosItems.length === 0 ? (
                  <div className="max-w-md mx-auto space-y-3">
                    <h4 className="font-bold text-slate-900 text-sm">{t('pos.noMenuItems')}</h4>
                    {isManager ? (
                      <div className="space-y-3">
                        <p className="text-xs text-slate-500">{t('pos.emptyMenuDesc')}</p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                        >
                          <UtensilsCrossed className="w-4 h-4" />
                          <span>{t('pos.settingsMenuBtn')}</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600 font-medium">{t('pos.askManager')}</p>
                    )}
                  </div>
                ) : (
                  <div className="max-w-md mx-auto space-y-1">
                    <h4 className="font-bold text-slate-900 text-sm">{t('pos.noMatching')}</h4>
                    <p className="text-xs text-slate-500">{t('pos.noMatchingDesc')}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:[grid-template-columns:repeat(auto-fill,minmax(200px,1fr))] gap-3">
                {filteredItems.map((item) => {
                  const stockInfo = stockById.get(item.id);
                  const isTracked = Boolean(item.trackStock);
                  const stockLevel = stockInfo?.level ?? 0;
                  const isOutByStock = isTracked && stockLevel <= 0;
                  const isLowStock = isTracked && stockInfo?.state === 'low';
                  const isAvailable = item.available !== false && !isOutByStock;
                  const attachedGroups = getItemOptionGroups(item, posOptionGroups);
                  const hasRequiredOptions = attachedGroups.some((g) => g.required);

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleCatalogClick(item)}
                      className={`bg-white rounded-xl border transition-all flex flex-col justify-between overflow-hidden group ${
                        isAvailable
                          ? 'border-slate-200 hover:border-emerald-400 shadow-xs hover:shadow-sm cursor-pointer active:scale-[0.98]'
                          : 'border-slate-200 bg-slate-50 opacity-60 grayscale-[40%] cursor-not-allowed'
                      }`}
                    >
                      <div className="relative h-24 aspect-[16/7] w-full bg-slate-900 overflow-hidden">
                        <img
                          src={item.image || createMenuPlaceholderSvg(item.category, item.name)}
                          alt={item.name}
                          width={400}
                          height={96}
                          loading="lazy"
                          decoding="async"
                          className={`w-full h-full object-cover transition-transform duration-500 ${
                            isAvailable ? 'group-hover:scale-105' : ''
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                        <span className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider text-white bg-slate-900/80 backdrop-blur-xs px-2 py-0.5 rounded-md">
                          {item.category}
                        </span>
                        {!isAvailable ? (
                          <span className="absolute top-2 right-2 text-[10px] font-bold uppercase tracking-wider text-white bg-rose-600/90 backdrop-blur-xs px-2 py-0.5 rounded-md shadow-xs">
                            {t('pos.outOfStock')}
                          </span>
                        ) : isLowStock ? (
                          <span className="absolute top-2 right-2 text-[10px] font-bold uppercase tracking-wider text-amber-950 bg-amber-300/95 backdrop-blur-xs px-2 py-0.5 rounded-md shadow-xs">
                            {t('pos.lowBadge')}
                          </span>
                        ) : null}
                      </div>

                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <h4
                            className={`font-bold text-xs line-clamp-2 ${
                              isAvailable
                                ? 'text-slate-900 group-hover:text-emerald-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {item.name}
                          </h4>
                          {attachedGroups.length > 0 && isAvailable && (
                            <span className="text-[11px] text-slate-500 block mt-0.5">
                              {hasRequiredOptions
                                ? t('pos.customizableHint')
                                : t('pos.optionalExtrasHint')}
                            </span>
                          )}
                          {!isAvailable ? (
                            <span className="text-[10px] text-rose-600 font-semibold block mt-0.5">
                              {t('pos.outOfStock')}
                            </span>
                          ) : isTracked ? (
                            <span
                              className={`text-[10px] font-mono tabular-nums font-semibold block mt-0.5 ${
                                isLowStock ? 'text-amber-700' : 'text-slate-500'
                              }`}
                            >
                              {item.unit
                                ? t('pos.leftWithUnit', { count: stockLevel, unit: item.unit })
                                : t('pos.leftCount', { count: stockLevel })}
                            </span>
                          ) : null}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span
                            className={`font-bold font-mono num text-sm ${
                              !isAvailable
                                ? 'text-slate-400'
                                : item.isComplimentary && item.price === 0
                                ? 'text-emerald-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {item.isComplimentary && item.price === 0
                              ? t('pos.complimentary')
                              : formatMoney(item.price)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCatalogClick(item);
                            }}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isAvailable
                                ? 'bg-slate-100 group-hover:bg-emerald-600 group-hover:text-white text-slate-600 cursor-pointer'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                            title={isAvailable ? t('pos.addToTicket') : t('pos.outOfStock')}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cart & Billing Target (Right 1 col) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-sm text-slate-900">{t('pos.activeOrderTicket')}</h3>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-[11px] text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                  >
                    {t('pos.clearAll')}
                  </button>
                )}
              </div>

              {/* Cart Item List */}
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 text-xs">
                {resolvedCartEntries.map(({ entry, unitPrice, selectedLabels, attachedGroups }) => (
                  <div
                    key={entry.lineKey}
                    className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{entry.item.name}</div>
                        {selectedLabels.length > 0 && (
                          <div className="text-[11px] text-slate-600 truncate">
                            {selectedLabels.join(' · ')}
                          </div>
                        )}
                        {entry.note && (
                          <div className="text-[11px] text-amber-800 italic truncate">
                            {entry.note}
                          </div>
                        )}
                        <div className="flex items-center gap-2 font-mono num text-slate-500 text-[11px]">
                          <span>{t('pos.each', { amount: formatMoney(unitPrice) })}</span>
                          {attachedGroups.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPickerState({
                                  item: entry.item,
                                  editingLineKey: entry.lineKey,
                                  selectedOptions: [...entry.selectedOptions],
                                  note: entry.note || ''
                                })
                              }
                              className="font-sans font-semibold text-emerald-700 hover:underline cursor-pointer"
                            >
                              {t('pos.editOptions')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (editingNoteLineKey === entry.lineKey) {
                                  setEditingNoteLineKey(null);
                                } else {
                                  setEditingNoteLineKey(entry.lineKey);
                                  setInlineNoteDraft(entry.note || '');
                                }
                              }}
                              className="font-sans font-semibold text-slate-600 hover:text-emerald-700 hover:underline cursor-pointer inline-flex items-center gap-1"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>{entry.note ? t('pos.editNote') : t('pos.addNote')}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.lineKey, -1)}
                          className="p-1 bg-white hover:bg-slate-200 rounded border border-slate-300 cursor-pointer"
                        >
                          <Minus className="w-3 h-3 text-slate-600" />
                        </button>
                        <span className="font-mono num font-bold w-5 text-center text-slate-900">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.lineKey, 1)}
                          className="p-1 bg-white hover:bg-slate-200 rounded border border-slate-300 cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-slate-600" />
                        </button>
                      </div>
                    </div>

                    {editingNoteLineKey === entry.lineKey && (
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200">
                        <input
                          type="text"
                          value={inlineNoteDraft}
                          onChange={(e) => setInlineNoteDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              saveInlineNote(entry.lineKey);
                            }
                          }}
                          placeholder={t('pos.kitchenNotePlaceholder')}
                          className="flex-1 text-[11px] px-2 py-1 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => saveInlineNote(entry.lineKey)}
                          className="px-2 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                        >
                          {t('pos.saveNote')}
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {cart.length === 0 && (
                  <div className="py-12 text-center text-slate-400 text-xs">
                    {t('pos.emptyTicket')}
                  </div>
                )}
              </div>
            </div>

            {/* Order Options & Checkout */}
            <div className="space-y-4 pt-3 border-t border-slate-200">
              {/* Target: Charge to Room vs Direct Pay */}
              <div className="space-y-2 text-xs">
                <span className="font-bold text-slate-700 block">{t('pos.billingDestination')}</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCheckoutModeChange('room')}
                    className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      checkoutMode === 'room'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Building className="w-3.5 h-3.5" />
                    <span>{t('pos.postToRoom')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckoutModeChange('direct')}
                    className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      checkoutMode === 'direct'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{t('pos.directCash')}</span>
                  </button>
                </div>
              </div>

              {/* Service Type Tagging */}
              <div className="space-y-1.5 text-xs">
                <span className="font-semibold text-slate-700 block">{t('pos.serviceTypeLabel')}</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['room_service', 'dine_in', 'takeaway'] as PosServiceType[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setServiceType(st)}
                      className={`p-1.5 rounded text-[11px] font-semibold border transition-all cursor-pointer truncate ${
                        serviceType === st
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {t(`pos.service.${st}`)}
                    </button>
                  ))}
                </div>
                {serviceType === 'dine_in' && (
                  <div className="pt-1">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      {t('pos.tableNumberLabel')}
                    </label>
                    <input
                      type="text"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder={t('pos.tableNumberPlaceholder')}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>

              {/* If Charge to Room: Select Occupied Room */}
              {checkoutMode === 'room' ? (
                <div className="space-y-1 text-xs">
                  <label className="font-semibold text-slate-700 block">{t('pos.selectInHouse')}</label>
                  {occupiedRooms.length > 0 ? (
                    <select
                      value={activeSelectedRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900"
                    >
                      {occupiedRooms.map((r) => {
                        const res = reservations.find((resItem) => resItem.id === r.currentReservationId);
                        return (
                          <option key={r.id} value={r.id}>
                            Room #{r.roomNumber} - {res?.guestName || 'Occupied'}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <div className="text-rose-600 bg-rose-50 p-2 rounded text-[11px]">
                      {t('pos.noRoomsOccupied')}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1 text-xs">
                  <label className="font-semibold text-slate-700 block">{t('pos.paymentMethod')}</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['cash', 'momo', 'orange_money'] as PaymentMethod[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDirectPaymentMethod(m)}
                        className={`p-1.5 rounded text-[11px] font-semibold border transition-all cursor-pointer ${
                          directPaymentMethod === m
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {tPaymentMethod(t, m)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Subtotal Calculation */}
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                <span className="text-xs font-semibold text-slate-500">{t('pos.totalDue')}</span>
                <span className="text-lg font-bold font-mono num text-emerald-700">
                  {formatMoney(subtotal)}
                </span>
              </div>

              <button
                onClick={handleProcessOrder}
                disabled={cart.length === 0 || (checkoutMode === 'room' && occupiedRooms.length === 0)}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {checkoutMode === 'room'
                    ? t('pos.appendRoomFolio', { amount: formatMoney(subtotal) })
                    : t('pos.processDirectSale', { amount: formatMoney(subtotal) })}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Order History Sub-View */
        <div className="space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <span className="text-xs font-medium text-slate-500 block">
                {t('pos.history.summaryOrders')}
              </span>
              <span className="text-xl font-bold font-mono num text-slate-900 mt-1 block">
                {completedOrders.length}
              </span>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <span className="text-xs font-medium text-slate-500 block">
                {t('pos.history.summaryDirect')}
              </span>
              <span className="text-xl font-bold font-mono num text-emerald-700 mt-1 block">
                {formatMoney(directSalesTotal)}
              </span>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <span className="text-xs font-medium text-slate-500 block">
                {t('pos.history.summaryRoom')}
              </span>
              <span className="text-xl font-bold font-mono num text-slate-900 mt-1 block">
                {formatMoney(roomChargesTotal)}
              </span>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('pos.history.title')}</h3>
              <p className="text-xs text-slate-500">
                {t('pos.history.subtitle', { count: posOrders.length })}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
                {(['all', 'direct', 'room'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setHistoryFilter(f)}
                    className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      historyFilter === f
                        ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f === 'all'
                      ? t('pos.history.filterAll')
                      : f === 'direct'
                      ? t('pos.history.filterDirect')
                      : t('pos.history.filterRoom')}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={t('pos.history.searchPlaceholder')}
                  className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Orders Table or Empty State */}
          {posOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <History className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">{t('pos.history.emptyTitle')}</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {t('pos.history.emptyDesc')}
              </p>
              <button
                type="button"
                onClick={() => setPosView('menu')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {t('pos.history.backToMenu')}
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
              {t('pos.history.noMatching')}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                      <th className="py-3 px-4">{t('pos.history.colOrder')}</th>
                      <th className="py-3 px-4">{t('pos.history.colService')}</th>
                      <th className="py-3 px-4">{t('pos.history.colItems')}</th>
                      <th className="py-3 px-4">{t('pos.history.colBilling')}</th>
                      <th className="py-3 px-4 text-right">{t('pos.history.colTotal')}</th>
                      <th className="py-3 px-4">{t('pos.history.colStatus')}</th>
                      <th className="py-3 px-4 text-right">{t('pos.history.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono num font-bold text-slate-900">
                            {order.orderNumber}
                          </div>
                          <div className="font-mono num text-[11px] text-slate-500">
                            {order.createdAt}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">
                            {t(`pos.service.${order.serviceType}`)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {order.mode === 'room' && order.roomNumber
                              ? `#${order.roomNumber}${order.guestName ? ` · ${order.guestName}` : ''}`
                              : order.tableNumber || order.createdBy}
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-slate-800 truncate">
                            {order.lines.map((l) => l.description).join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                          {order.mode === 'room'
                            ? t('pos.postToRoom')
                            : tPaymentMethod(t, order.paymentMethod || 'cash')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono num font-bold text-slate-900 whitespace-nowrap">
                          {formatMoney(order.subtotal)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {order.status === 'voided' ? (
                            <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                              <Ban className="w-3.5 h-3.5" />
                              {t('pos.history.statusVoided')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('pos.history.statusCompleted')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(order)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>{t('pos.history.receiptBtn')}</span>
                            </button>
                            {canVoidTransactions &&
                              order.status === 'completed' &&
                              order.mode === 'direct' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVoidingOrder(order);
                                    setVoidReason('');
                                    setVoidError(null);
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>{t('pos.history.voidBtn')}</span>
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Customize Dish / Sides, Quantities, Stock & Kitchen Notes Modal */}
      {pickerState && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('pos.customizeTitle', { name: pickerState.item.name })}
          onClick={() => setPickerState(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-5 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t('pos.customizeTitle', { name: pickerState.item.name })}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono num">
                  {pickerState.item.isComplimentary && pickerState.item.price === 0
                    ? `${t('pos.complimentary')} (${formatMoney(0)})`
                    : formatMoney(pickerState.item.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerState(null)}
                aria-label={t('common.close')}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {pickerGroups.map((group) => {
                const breakdown = pickerLiveBreakdownByGroup.get(group.id);
                const freeAllowance = group.freeAllowance ?? 0;
                const extraPrice = group.extraUnitPrice ?? 0;

                return (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{group.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {group.selectionMode === 'single'
                          ? t('pos.singleChoiceLabel')
                          : t('pos.multiChoiceLabel')}
                        {' · '}
                        {group.required ? t('pos.requiredChoice') : t('pos.optionalChoice')}
                      </span>
                    </div>

                    {(freeAllowance > 0 || extraPrice > 0) && (
                      <p className="text-[11px] text-slate-600">
                        {breakdown && breakdown.totalUnits > 0
                          ? t('pos.allowanceUsage', {
                              free: breakdown.freeUnitsUsed,
                              extra: breakdown.extraUnits,
                              amount: formatMoney(breakdown.extraFee)
                            })
                          : t('pos.allowanceHint', {
                              free: freeAllowance,
                              extra: formatMoney(extraPrice)
                            })}
                      </p>
                    )}

                    <div className="space-y-1.5">
                      {group.options.map((opt) => {
                        const qty = getPickerOptionQty(opt.id);
                        const isSelected = qty > 0;
                        const linkedItem = opt.linkedItemId ? itemById.get(opt.linkedItemId) : undefined;
                        const linkedTracked = Boolean(linkedItem?.trackStock);
                        const linkedRemaining = linkedTracked
                          ? Math.max(
                              0,
                              (stockById.get(linkedItem!.id)?.level ?? 0) -
                                getCartDemandForItem(
                                  linkedItem!.id,
                                  pickerState.editingLineKey || undefined
                                )
                            )
                          : Infinity;
                        const linkedOut =
                          Boolean(linkedItem && linkedItem.available === false) ||
                          (linkedTracked && linkedRemaining < (opt.stockPerUnit ?? 1));
                        const disabled = !opt.available || (linkedOut && qty === 0);

                        if (group.allowQuantity) {
                          return (
                            <div
                              key={opt.id}
                              className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                                disabled
                                  ? 'border-slate-200 bg-slate-50 text-slate-400'
                                  : isSelected
                                  ? 'border-emerald-500 bg-emerald-50/70 text-slate-900'
                                  : 'border-slate-200 bg-white text-slate-800'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <span className={`font-semibold block truncate ${disabled ? 'line-through' : ''}`}>
                                  {opt.name}
                                </span>
                                <span className="text-[11px] text-slate-500 font-mono num block">
                                  {opt.priceDelta > 0
                                    ? `+${formatMoney(opt.priceDelta)}`
                                    : freeAllowance > 0
                                    ? t('pos.includedFree')
                                    : formatMoney(0)}
                                  {linkedTracked && ` · ${t('pos.leftCount', { count: linkedRemaining })}`}
                                  {!opt.available && ` · ${t('pos.unavailableChoice')}`}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={qty <= 0}
                                  aria-label={`Decrease ${opt.name}`}
                                  onClick={() => setPickerOptionQty(group, opt.id, qty - 1)}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5 text-slate-700" />
                                </button>
                                <span className="font-mono num font-bold w-6 text-center text-slate-900">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  disabled={disabled}
                                  aria-label={`Increase ${opt.name}`}
                                  onClick={() => setPickerOptionQty(group, opt.id, qty + 1)}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-400 disabled:opacity-40 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5 text-slate-700" />
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => togglePickerOption(group, opt.id)}
                            className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                              disabled
                                ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                                : isSelected
                                ? 'border-emerald-500 bg-emerald-50/70 text-slate-900 cursor-pointer'
                                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 shrink-0 border flex items-center justify-center ${
                                  group.selectionMode === 'single' ? 'rounded-full' : 'rounded'
                                } ${
                                  isSelected
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                              </span>
                              <span className={`font-semibold truncate ${disabled ? 'line-through' : ''}`}>
                                {opt.name}
                              </span>
                              {linkedTracked && (
                                <span className="text-[11px] font-mono num text-slate-500 shrink-0">
                                  ({t('pos.leftCount', { count: linkedRemaining })})
                                </span>
                              )}
                              {!opt.available && (
                                <span className="text-[11px] text-rose-500 shrink-0">
                                  ({t('pos.unavailableChoice')})
                                </span>
                              )}
                            </span>

                            <span className="font-mono num font-semibold shrink-0 text-slate-700">
                              {opt.priceDelta > 0
                                ? `+${formatMoney(opt.priceDelta)}`
                                : t('pos.includedFree')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Kitchen / Allergy Note inside Picker */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('pos.kitchenNoteLabel')}
                </label>
                <input
                  type="text"
                  value={pickerState.note}
                  onChange={(e) =>
                    setPickerState((prev) => (prev ? { ...prev, note: e.target.value } : null))
                  }
                  placeholder={t('pos.kitchenNotePlaceholder')}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-600">{t('pos.unitTotal')}</span>
                <span className="text-base font-bold font-mono num text-emerald-700">
                  {formatMoney(pickerUnitTotal)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPickerState(null)}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  disabled={!pickerResolved?.ok}
                  onClick={() => {
                    if (!pickerState || !pickerResolved?.ok) return;
                    upsertCartLine(
                      pickerState.item,
                      pickerState.selectedOptions,
                      pickerState.note,
                      pickerState.editingLineKey
                    );
                    setPickerState(null);
                  }}
                  className="min-h-[44px] px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl cursor-pointer"
                >
                  {pickerState.editingLineKey
                    ? t('pos.confirmCustomization')
                    : t('pos.addToTicket')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable POS Receipt Modal */}
      {receiptOrder && (
        <PosReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
      )}

      {/* Void Direct POS Order Modal */}
      {voidingOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('pos.history.voidTitle')}
          onClick={() => setVoidingOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-full bg-rose-100">
                <AlertTriangle className="w-5 h-5 text-rose-700" />
              </div>
              <h3 className="font-bold text-sm text-slate-900">{t('pos.history.voidTitle')}</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {t('pos.history.voidPrompt', {
                orderNumber: voidingOrder.orderNumber,
                amount: formatMoney(voidingOrder.subtotal)
              })}
            </p>

            {voidError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                {voidError}
              </div>
            )}

            <form onSubmit={handleConfirmVoid} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('pos.history.voidReasonLabel')}
                </label>
                <input
                  type="text"
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder={t('pos.history.voidReasonPlaceholder')}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-500"
                  required
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVoidingOrder(null)}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer"
                >
                  {t('pos.history.confirmVoidBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
