import React, { useState } from 'react';
import { useHMS } from '../../context/HMSContext';
import { PosItem, PosOptionGroup } from '../../types/hms';
import { POS_CATEGORIES, validatePosItem } from '../../utils/posItems';
import { validatePosOptionGroup } from '../../utils/posOptions';
import {
  UtensilsCrossed,
  Plus,
  Edit2,
  Trash2,
  Power,
  Search,
  AlertTriangle,
  X,
  SlidersHorizontal
} from 'lucide-react';
import { useT } from '../../i18n/LanguageContext';
import { resultMessage } from '../../i18n/messages';
import { tMenuCategory, tPosStockStatus, tPosActiveStatus } from '../../i18n/labels';
import { MoneyInput } from '../ui/MoneyInput';

interface DraftOptionChoice {
  id?: string;
  name: string;
  priceDelta: number;
  available: boolean;
  maxQty?: number;
  linkedItemId?: string;
  stockPerUnit?: number;
}

export const MenuSettings: React.FC = () => {
  const {
    posItems,
    posOptionGroups,
    activeBranchId,
    activeBranch,
    addPosItem,
    updatePosItem,
    togglePosItemActive,
    deletePosItem,
    addPosOptionGroup,
    updatePosOptionGroup,
    deletePosOptionGroup,
    formatMoney
  } = useHMS();
  const { t } = useT();

  // Sub-tab: Dishes vs Sides & Add-Ons
  const [subTab, setSubTab] = useState<'dishes' | 'options'>('dishes');

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Add/Edit Dish modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PosItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<PosItem['category']>('Meals');
  const [formPrice, setFormPrice] = useState<number | ''>(5000);
  const [formComplimentary, setFormComplimentary] = useState(false);
  const [formOptionGroupIds, setFormOptionGroupIds] = useState<string[]>([]);
  const [formAvailable, setFormAvailable] = useState(true);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formImage, setFormImage] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formTrackStock, setFormTrackStock] = useState(false);
  const [formOpeningStock, setFormOpeningStock] = useState<string>('0');
  const [formThreshold, setFormThreshold] = useState<string>('5');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Dish confirmation modal state
  const [deletingItem, setDeletingItem] = useState<PosItem | null>(null);

  // Add/Edit Option Group modal state
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PosOptionGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupMode, setGroupMode] = useState<'single' | 'multiple'>('single');
  const [groupRequired, setGroupRequired] = useState(true);
  const [groupAllowQty, setGroupAllowQty] = useState(false);
  const [groupFreeAllowance, setGroupFreeAllowance] = useState<number>(0);
  const [groupExtraPrice, setGroupExtraPrice] = useState<number>(0);
  const [groupMaxTotal, setGroupMaxTotal] = useState<string>('');
  const [groupChoices, setGroupChoices] = useState<DraftOptionChoice[]>([
    { name: '', priceDelta: 0, available: true }
  ]);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<PosOptionGroup | null>(null);

  const trackedPosItems = posItems.filter((item) => item.trackStock);
  const itemNameById = new Map(posItems.map((i) => [i.id, i.name]));

  const groupNameById = new Map(posOptionGroups.map((g) => [g.id, g.name]));

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory('Meals');
    setFormPrice(5000);
    setFormComplimentary(false);
    setFormOptionGroupIds([]);
    setFormAvailable(true);
    setFormIsActive(true);
    setFormImage('');
    setFormUnit('');
    setFormTrackStock(false);
    setFormOpeningStock('0');
    setFormThreshold('5');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: PosItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormPrice(item.price);
    setFormComplimentary(Boolean(item.isComplimentary));
    setFormOptionGroupIds(item.optionGroupIds ? [...item.optionGroupIds] : []);
    setFormAvailable(item.available !== false);
    setFormIsActive(item.isActive !== false);
    setFormImage(item.image || '');
    setFormUnit(item.unit || '');
    setFormTrackStock(Boolean(item.trackStock));
    setFormOpeningStock('0');
    setFormThreshold(String(item.lowStockThreshold ?? 5));
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setFormError(null);
  };

  const handleComplimentaryToggle = (checked: boolean) => {
    setFormComplimentary(checked);
    if (checked) {
      setFormPrice(0);
    } else if (!formPrice || formPrice === 0) {
      setFormPrice(5000);
    }
  };

  const toggleDishOptionGroup = (groupId: string) => {
    setFormOptionGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const priceNum = formComplimentary
      ? 0
      : typeof formPrice === 'number'
      ? formPrice
      : parseInt(String(formPrice), 10);

    const validation = validatePosItem(
      {
        name: formName,
        category: formCategory,
        price: priceNum,
        isComplimentary: formComplimentary
      },
      posItems,
      editingItem?.id
    );

    if (!validation.valid) {
      setFormError(
        validation.errorKey
          ? t(validation.errorKey, validation.errorVars)
          : validation.error || t('menu.errInvalidDetails')
      );
      return;
    }

    const thresholdTrimmed = formThreshold.trim();
    if (!/^\d+$/.test(thresholdTrimmed)) {
      setFormError(t('err.menu.thresholdInvalid'));
      return;
    }
    const thresholdNum = parseInt(thresholdTrimmed, 10);

    if (editingItem) {
      const res = updatePosItem(editingItem.id, {
        name: formName.trim(),
        category: formCategory,
        price: priceNum,
        isComplimentary: formComplimentary,
        optionGroupIds: formOptionGroupIds,
        available: formAvailable,
        isActive: formIsActive,
        image: formImage.trim() || undefined,
        unit: formUnit.trim() || undefined,
        trackStock: formTrackStock,
        lowStockThreshold: thresholdNum
      });
      if (!res.success) {
        setFormError(resultMessage(t, res, 'menu.errUpdateFailed'));
        return;
      }
    } else {
      let openingQty: number | undefined;
      if (formTrackStock && activeBranchId !== 'all') {
        const openingTrimmed = formOpeningStock.trim() || '0';
        if (!/^\d+$/.test(openingTrimmed)) {
          setFormError(t('err.stock.openingNonNegative'));
          return;
        }
        openingQty = parseInt(openingTrimmed, 10);
      }

      const res = addPosItem(
        {
          name: formName.trim(),
          category: formCategory,
          price: priceNum,
          isComplimentary: formComplimentary,
          optionGroupIds: formOptionGroupIds,
          available: formAvailable,
          isActive: formIsActive,
          image: formImage.trim() || undefined,
          unit: formUnit.trim() || undefined,
          trackStock: formTrackStock,
          lowStockThreshold: thresholdNum
        },
        formTrackStock && activeBranchId !== 'all'
          ? { openingStock: openingQty, branchId: activeBranchId }
          : undefined
      );
      if (!res.success) {
        setFormError(resultMessage(t, res, 'menu.errAddFailed'));
        return;
      }
    }

    closeModal();
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    deletePosItem(deletingItem.id);
    setDeletingItem(null);
  };

  // Option group modal handlers
  const openAddGroupModal = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupMode('single');
    setGroupRequired(true);
    setGroupAllowQty(false);
    setGroupFreeAllowance(0);
    setGroupExtraPrice(0);
    setGroupMaxTotal('');
    setGroupChoices([
      { name: '', priceDelta: 0, available: true },
      { name: '', priceDelta: 0, available: true }
    ]);
    setGroupError(null);
    setIsGroupModalOpen(true);
  };

  const openEditGroupModal = (group: PosOptionGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupMode(group.selectionMode);
    setGroupRequired(group.required);
    setGroupAllowQty(Boolean(group.allowQuantity));
    setGroupFreeAllowance(group.freeAllowance ?? 0);
    setGroupExtraPrice(group.extraUnitPrice ?? 0);
    setGroupMaxTotal(group.maxTotalQty ? String(group.maxTotalQty) : '');
    setGroupChoices(group.options.map((o) => ({ ...o })));
    setGroupError(null);
    setIsGroupModalOpen(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    setGroupError(null);

    const maxTotalTrimmed = groupMaxTotal.trim();
    let parsedMaxTotal: number | undefined;
    if (maxTotalTrimmed !== '') {
      if (!/^\d+$/.test(maxTotalTrimmed) || parseInt(maxTotalTrimmed, 10) < 1) {
        setGroupError(t('err.optionGroup.invalidMaxQty'));
        return;
      }
      parsedMaxTotal = parseInt(maxTotalTrimmed, 10);
    }

    const payload = {
      name: groupName,
      selectionMode: groupMode,
      required: groupRequired,
      allowQuantity: groupAllowQty,
      freeAllowance: groupFreeAllowance,
      extraUnitPrice: groupExtraPrice,
      ...(parsedMaxTotal !== undefined ? { maxTotalQty: parsedMaxTotal } : {}),
      options: groupChoices.map((c) => ({
        ...c,
        ...(c.linkedItemId ? { stockPerUnit: c.stockPerUnit || 1 } : { linkedItemId: undefined, stockPerUnit: undefined })
      }))
    };

    const validation = validatePosOptionGroup(payload, posOptionGroups, editingGroup?.id);
    if (!validation.valid) {
      setGroupError(
        validation.errorKey
          ? t(validation.errorKey, validation.errorVars)
          : t('err.optionGroup.invalid')
      );
      return;
    }

    const res = editingGroup
      ? updatePosOptionGroup(editingGroup.id, payload)
      : addPosOptionGroup(payload);

    if (!res.success) {
      setGroupError(resultMessage(t, res, 'err.optionGroup.invalid'));
      return;
    }

    setIsGroupModalOpen(false);
    setEditingGroup(null);
  };

  const handleConfirmDeleteGroup = () => {
    if (!deletingGroup) return;
    deletePosOptionGroup(deletingGroup.id);
    setDeletingGroup(null);
  };

  // Filter items
  const filteredItems = posItems.filter((item) => {
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      const matchName = item.name.toLowerCase().includes(q);
      const matchCategory = item.category.toLowerCase().includes(q);
      if (!matchName && !matchCategory) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-indigo-600" />
            {subTab === 'dishes' ? t('menu.headerTitle') : t('menu.optionGroups.title')}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {subTab === 'dishes'
              ? t('menu.headerSubtitle', { count: posItems.length })
              : t('menu.optionGroups.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubTab('dishes')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                subTab === 'dishes'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('menu.tabDishes')} ({posItems.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('options')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                subTab === 'options'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('menu.tabOptionGroups')} ({posOptionGroups.length})
            </button>
          </div>

          <button
            type="button"
            onClick={subTab === 'dishes' ? openAddModal : openAddGroupModal}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {subTab === 'dishes' ? t('menu.addItemBtn') : t('menu.optionGroups.addBtn')}
            </span>
          </button>
        </div>
      </div>

      {subTab === 'dishes' ? (
        <>
          {/* Category Tabs & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'All'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t('menu.allCategories', { count: posItems.length })}
              </button>
              {POS_CATEGORIES.map((cat) => {
                const count = posItems.filter((i) => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tMenuCategory(t, cat)} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={t('menu.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Dishes Table */}
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                <UtensilsCrossed className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h4 className="font-bold text-slate-900 text-sm">
                  {posItems.length === 0 ? t('menu.noItemsTitle') : t('menu.noMatchingTitle')}
                </h4>
                <p className="text-xs text-slate-500">
                  {posItems.length === 0 ? t('menu.noItemsDesc') : t('menu.noMatchingDesc')}
                </p>
              </div>
              {posItems.length === 0 && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('menu.addFirstBtn')}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">{t('menu.colName')}</th>
                      <th className="py-3 px-4">{t('menu.colCategory')}</th>
                      <th className="py-3 px-4 text-right">{t('menu.colPrice')}</th>
                      <th className="py-3 px-4 text-center">{t('menu.colInStock')}</th>
                      <th className="py-3 px-4 text-center">{t('menu.colOnMenu')}</th>
                      <th className="py-3 px-4 text-right">{t('menu.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.map((item) => {
                      const isActive = item.isActive !== false;
                      const attachedNames = (item.optionGroupIds || [])
                        .map((gid) => groupNameById.get(gid))
                        .filter(Boolean) as string[];
                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            !isActive ? 'bg-slate-50/50 opacity-60' : ''
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  width={40}
                                  height={40}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500 font-bold text-xs">
                                  {item.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <span className="font-bold text-slate-900 block">{item.name}</span>
                                <span className="text-[11px] text-slate-500 block">
                                  {item.isComplimentary && item.price === 0 ? `${t('pos.complimentary')}` : ''}
                                  {item.isComplimentary && item.price === 0 && attachedNames.length > 0 ? ' · ' : ''}
                                  {attachedNames.join(' · ')}
                                  {(item.unit || item.trackStock) &&
                                  ((item.isComplimentary && item.price === 0) || attachedNames.length > 0)
                                    ? ' · '
                                    : ''}
                                  {item.unit ? item.unit : ''}
                                  {item.unit && item.trackStock ? ' · ' : ''}
                                  {item.trackStock ? t('inventory.summaryTracked') : ''}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                              {tMenuCategory(t, item.category)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono num font-bold text-slate-900">
                            {item.isComplimentary && item.price === 0 ? (
                              <span className="text-emerald-700">{t('pos.complimentary')}</span>
                            ) : (
                              formatMoney(item.price)
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => updatePosItem(item.id, { available: !item.available })}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                item.available
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                              }`}
                              title={t('menu.toggleInStockTooltip')}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${item.available ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                              {tPosStockStatus(t, item.available)}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => togglePosItemActive(item.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                isActive
                                  ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                                  : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                              }`}
                              title={t('menu.toggleOnMenuTooltip')}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-teal-500' : 'bg-slate-400'}`} />
                              {tPosActiveStatus(t, isActive)}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
                                title={t('menu.editItemTooltip')}
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePosItemActive(item.id)}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  isActive
                                    ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                    : 'border-teal-200 text-teal-700 hover:bg-teal-50'
                                }`}
                                title={isActive ? t('menu.deactivateItemTooltip') : t('menu.activateItemTooltip')}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingItem(item)}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                                title={t('menu.deleteItemTooltip')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Reusable Sides & Add-Ons Catalog */
        <>
          {posOptionGroups.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                <SlidersHorizontal className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h4 className="font-bold text-slate-900 text-sm">{t('menu.optionGroups.emptyTitle')}</h4>
                <p className="text-xs text-slate-500">{t('menu.optionGroups.emptyDesc')}</p>
              </div>
              <button
                type="button"
                onClick={openAddGroupModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t('menu.optionGroups.addBtn')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {posOptionGroups.map((group) => {
                const usedCount = posItems.filter((item) =>
                  item.optionGroupIds?.includes(group.id)
                ).length;
                return (
                  <div
                    key={group.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{group.name}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {group.selectionMode === 'single'
                              ? t('pos.singleChoiceLabel')
                              : t('pos.multiChoiceLabel')}
                            {' · '}
                            {group.required ? t('pos.requiredChoice') : t('pos.optionalChoice')}
                            {group.allowQuantity && ` · ${t('pos.qtyAllowedLabel')}`}
                            {(group.freeAllowance ?? 0) > 0 &&
                              ` · ${t('menu.optionGroups.freeAllowanceSummary', {
                                count: group.freeAllowance ?? 0
                              })}`}
                            {(group.extraUnitPrice ?? 0) > 0 &&
                              ` · ${t('menu.optionGroups.extraUnitSummary', {
                                amount: formatMoney(group.extraUnitPrice ?? 0)
                              })}`}
                            {' · '}
                            {t('menu.optionGroups.usedByCount', { count: usedCount })}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditGroupModal(group)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title={t('menu.optionGroups.editTitle')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingGroup(group)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title={t('menu.optionGroups.deleteTitle')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border-t border-slate-100 pt-1">
                        {group.options.map((opt) => (
                          <div
                            key={opt.id}
                            className={`py-1.5 flex items-center justify-between gap-2 text-xs ${
                              opt.available ? 'text-slate-800' : 'text-slate-400 line-through'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="font-medium block truncate">
                                {opt.name}
                                {!opt.available && ` (${t('pos.unavailableChoice')})`}
                              </span>
                              {opt.linkedItemId && itemNameById.get(opt.linkedItemId) && (
                                <span className="text-[11px] text-slate-500 block truncate">
                                  {t('menu.optionGroups.linkedToStock', {
                                    name: itemNameById.get(opt.linkedItemId)!,
                                    units: opt.stockPerUnit ?? 1
                                  })}
                                </span>
                              )}
                            </div>
                            <span className="font-mono num font-semibold text-slate-700 shrink-0">
                              {opt.priceDelta > 0
                                ? `+${formatMoney(opt.priceDelta)}`
                                : t('pos.includedFree')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Dish Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-indigo-600" />
                {editingItem ? t('menu.editItemTitle') : t('menu.addItemTitle')}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('menu.formName')}
                </label>
                <input
                  type="text"
                  placeholder={t('menu.formNamePlaceholder')}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('menu.formCategory')}
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as PosItem['category'])}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    {POS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {tMenuCategory(t, cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('menu.formPrice', { currency: 'FCFA' })}
                  </label>
                  <MoneyInput
                    value={formComplimentary ? 0 : typeof formPrice === 'number' ? formPrice : 0}
                    onChange={(n) => setFormPrice(n)}
                    disabled={formComplimentary}
                    placeholder="5000"
                    allowEmpty
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formComplimentary}
                  onChange={(e) => handleComplimentaryToggle(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>
                  <span className="block">{t('menu.formComplimentary')}</span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    {t('menu.formComplimentaryDesc')}
                  </span>
                </span>
              </label>

              {/* Reusable Option Groups attachment */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="block text-xs font-semibold text-slate-700">
                  {t('menu.attachOptionGroups')}
                </span>
                {posOptionGroups.length === 0 ? (
                  <p className="text-[11px] text-slate-500">{t('menu.noOptionGroupsHint')}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {posOptionGroups.map((grp) => {
                      const checked = formOptionGroupIds.includes(grp.id);
                      return (
                        <label
                          key={grp.id}
                          className={`flex items-start gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'border-indigo-300 bg-indigo-50/50 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDishOptionGroup(grp.id)}
                            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span className="min-w-0">
                            <span className="block font-semibold truncate">{grp.name}</span>
                            <span className="block text-[11px] text-slate-500">
                              {grp.selectionMode === 'single'
                                ? t('pos.singleChoiceLabel')
                                : t('pos.multiChoiceLabel')}
                              {' · '}
                              {grp.required ? t('pos.requiredChoice') : t('pos.optionalChoice')}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('menu.formUnit')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('menu.formUnitPlaceholder')}
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('menu.formImage')}
                  </label>
                  <input
                    type="url"
                    placeholder={t('menu.formImagePlaceholder')}
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <label className="flex items-start gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formTrackStock}
                    onChange={(e) => setFormTrackStock(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>
                    <span className="block">{t('menu.formTrackStock')}</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      {t('menu.formTrackStockDesc')}
                    </span>
                  </span>
                </label>

                {formTrackStock && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-5">
                    {!editingItem && activeBranchId !== 'all' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t('menu.formOpeningStock', { branch: activeBranch?.name || activeBranchId })}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formOpeningStock}
                          onChange={(e) => setFormOpeningStock(e.target.value)}
                          className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t('menu.formThreshold')}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formThreshold}
                        onChange={(e) => setFormThreshold(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>{t('menu.status.onMenu')}</span>
                  <span className="text-[11px] text-slate-500 font-normal">{t('menu.formOnMenuDesc')}</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formAvailable}
                    onChange={(e) => setFormAvailable(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>{t('menu.status.inStock')}</span>
                  <span className="text-[11px] text-slate-500 font-normal">{t('menu.formInStockDesc')}</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm cursor-pointer"
                >
                  {editingItem ? t('common.saveChanges') : t('menu.createItem')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Option Group Modal */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-indigo-600" />
                {editingGroup ? t('menu.optionGroups.editTitle') : t('menu.optionGroups.createTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {groupError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{groupError}</span>
              </div>
            )}

            <form onSubmit={handleSaveGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('menu.optionGroups.nameLabel')}
                </label>
                <input
                  type="text"
                  placeholder={t('menu.optionGroups.namePlaceholder')}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('menu.optionGroups.modeLabel')}
                  </label>
                  <select
                    value={groupMode}
                    onChange={(e) => setGroupMode(e.target.value as 'single' | 'multiple')}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="single">{t('menu.optionGroups.modeSingle')}</option>
                    <option value="multiple">{t('menu.optionGroups.modeMultiple')}</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer sm:pt-5">
                  <input
                    type="checkbox"
                    checked={groupRequired}
                    onChange={(e) => setGroupRequired(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>{t('menu.optionGroups.requiredLabel')}</span>
                </label>
              </div>

              {/* Quantity & Free Allowance Settings */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <label className="flex items-start gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={groupAllowQty}
                    onChange={(e) => setGroupAllowQty(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>
                    <span className="block">{t('menu.optionGroups.allowQtyLabel')}</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      {t('menu.optionGroups.allowQtyDesc')}
                    </span>
                  </span>
                </label>

                {groupAllowQty && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pl-5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {t('menu.optionGroups.freeAllowanceLabel')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={groupFreeAllowance}
                        onChange={(e) =>
                          setGroupFreeAllowance(Math.max(0, parseInt(e.target.value || '0', 10) || 0))
                        }
                        className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {t('menu.optionGroups.extraPriceLabel')}
                      </label>
                      <MoneyInput
                        value={groupExtraPrice}
                        onChange={(n) => setGroupExtraPrice(n)}
                        placeholder="0"
                        className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {t('menu.optionGroups.maxTotalLabel')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="—"
                        value={groupMaxTotal}
                        onChange={(e) => setGroupMaxTotal(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {t('menu.optionGroups.choicesLabel')}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setGroupChoices((prev) => [
                        ...prev,
                        { name: '', priceDelta: 0, available: true }
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('menu.optionGroups.addChoiceBtn')}</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {groupChoices.map((choice, idx) => (
                    <div
                      key={choice.id || idx}
                      className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                    >
                      <div className="grid grid-cols-[minmax(0,1fr)_105px_auto_auto] gap-2 items-center">
                        <input
                          type="text"
                          placeholder={t('menu.optionGroups.choiceNamePlaceholder')}
                          value={choice.name}
                          onChange={(e) =>
                            setGroupChoices((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c))
                            )
                          }
                          className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          required
                        />
                        <MoneyInput
                          value={choice.priceDelta}
                          onChange={(n) =>
                            setGroupChoices((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, priceDelta: n } : c))
                            )
                          }
                          aria-label={t('menu.optionGroups.choiceDeltaLabel')}
                          placeholder="0"
                          className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold text-right focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <label
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                          title={t('menu.optionGroups.choiceAvailable')}
                        >
                          <input
                            type="checkbox"
                            checked={choice.available}
                            onChange={(e) =>
                              setGroupChoices((prev) =>
                                prev.map((c, i) =>
                                  i === idx ? { ...c, available: e.target.checked } : c
                                )
                              )
                            }
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <span>{t('menu.optionGroups.choiceAvailable')}</span>
                        </label>
                        {groupChoices.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setGroupChoices((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {(groupAllowQty || trackedPosItems.length > 0) && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {groupAllowQty && (
                            <label className="inline-flex items-center gap-1.5 text-slate-600">
                              <span>{t('menu.optionGroups.maxChoiceQtyLabel')}:</span>
                              <input
                                type="number"
                                min={1}
                                step={1}
                                placeholder="—"
                                value={choice.maxQty ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const nextMax = raw === '' ? undefined : Math.max(1, parseInt(raw, 10) || 1);
                                  setGroupChoices((prev) =>
                                    prev.map((c, i) => (i === idx ? { ...c, maxQty: nextMax } : c))
                                  );
                                }}
                                className="w-16 text-xs p-1 bg-white border border-slate-300 rounded text-slate-900 font-mono"
                              />
                            </label>
                          )}
                          {trackedPosItems.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                              <select
                                aria-label={t('menu.optionGroups.linkedStockLabel')}
                                value={choice.linkedItemId || ''}
                                onChange={(e) => {
                                  const val = e.target.value || undefined;
                                  setGroupChoices((prev) =>
                                    prev.map((c, i) =>
                                      i === idx
                                        ? {
                                            ...c,
                                            linkedItemId: val,
                                            stockPerUnit: val ? c.stockPerUnit || 1 : undefined
                                          }
                                        : c
                                    )
                                  );
                                }}
                                className="flex-1 text-xs p-1 bg-white border border-slate-300 rounded text-slate-800"
                              >
                                <option value="">{t('menu.optionGroups.noLinkedStock')}</option>
                                {trackedPosItems.map((ti) => (
                                  <option key={ti.id} value={ti.id}>
                                    {ti.name}
                                  </option>
                                ))}
                              </select>
                              {choice.linkedItemId && (
                                <label className="inline-flex items-center gap-1 text-slate-600 whitespace-nowrap">
                                  <span>{t('menu.optionGroups.stockPerUnitLabel')}:</span>
                                  <input
                                    type="number"
                                    min={1}
                                    step={1}
                                    value={choice.stockPerUnit ?? 1}
                                    onChange={(e) => {
                                      const u = Math.max(1, parseInt(e.target.value || '1', 10) || 1);
                                      setGroupChoices((prev) =>
                                        prev.map((c, i) =>
                                          i === idx ? { ...c, stockPerUnit: u } : c
                                        )
                                      );
                                    }}
                                    className="w-12 text-xs p-1 bg-white border border-slate-300 rounded text-slate-900 font-mono"
                                  />
                                </label>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm cursor-pointer"
                >
                  {t('common.saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Dish Confirmation Modal */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-full bg-rose-100">
                <AlertTriangle className="w-5 h-5 text-rose-700" />
              </div>
              <h3 className="font-bold text-sm text-slate-900">{t('menu.deleteItemTitle')}</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {t('menu.deleteItemPrompt', { name: deletingItem.name })}
            </p>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm cursor-pointer"
              >
                {t('menu.deleteConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Option Group Confirmation Modal */}
      {deletingGroup && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-full bg-rose-100">
                <AlertTriangle className="w-5 h-5 text-rose-700" />
              </div>
              <h3 className="font-bold text-sm text-slate-900">{t('menu.optionGroups.deleteTitle')}</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {t('menu.optionGroups.deletePrompt', { name: deletingGroup.name })}
            </p>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingGroup(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteGroup}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm cursor-pointer"
              >
                {t('menu.deleteConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
