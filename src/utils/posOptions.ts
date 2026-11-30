import {
  PosItem,
  PosOptionChoice,
  PosOptionGroup,
  PosOptionSelection,
  PosOrderLineOption
} from '../types/hms';

export interface ValidatePosOptionGroupInput {
  name: string;
  selectionMode: 'single' | 'multiple';
  required: boolean;
  allowQuantity?: boolean;
  freeAllowance?: number;
  extraUnitPrice?: number;
  maxTotalQty?: number;
  options: Array<{
    id?: string;
    name: string;
    priceDelta: number;
    available: boolean;
    maxQty?: number;
    linkedItemId?: string;
    stockPerUnit?: number;
  }>;
}

export interface ValidatePosOptionGroupResult {
  valid: boolean;
  errorKey?: string;
  errorVars?: Record<string, string | number>;
}

export function validatePosOptionGroup(
  input: ValidatePosOptionGroupInput,
  existingGroups: PosOptionGroup[],
  editingId?: string
): ValidatePosOptionGroupResult {
  const trimmedName = typeof input.name === 'string' ? input.name.trim() : '';
  if (trimmedName.length < 2) {
    return { valid: false, errorKey: 'err.optionGroup.nameMin' };
  }

  const normalizedName = trimmedName.toLowerCase();
  if (
    existingGroups.some(
      (g) => g.id !== editingId && g.name.trim().toLowerCase() === normalizedName
    )
  ) {
    return {
      valid: false,
      errorKey: 'err.optionGroup.duplicateName',
      errorVars: { name: trimmedName }
    };
  }

  if (input.selectionMode !== 'single' && input.selectionMode !== 'multiple') {
    return { valid: false, errorKey: 'err.optionGroup.invalidMode' };
  }

  if (
    input.freeAllowance !== undefined &&
    (typeof input.freeAllowance !== 'number' ||
      isNaN(input.freeAllowance) ||
      !Number.isInteger(input.freeAllowance) ||
      input.freeAllowance < 0)
  ) {
    return { valid: false, errorKey: 'err.optionGroup.invalidFreeAllowance' };
  }

  if (
    input.extraUnitPrice !== undefined &&
    (typeof input.extraUnitPrice !== 'number' ||
      isNaN(input.extraUnitPrice) ||
      !Number.isInteger(input.extraUnitPrice) ||
      input.extraUnitPrice < 0)
  ) {
    return { valid: false, errorKey: 'err.optionGroup.invalidExtraPrice' };
  }

  if (
    input.maxTotalQty !== undefined &&
    (typeof input.maxTotalQty !== 'number' ||
      isNaN(input.maxTotalQty) ||
      !Number.isInteger(input.maxTotalQty) ||
      input.maxTotalQty < 1)
  ) {
    return { valid: false, errorKey: 'err.optionGroup.invalidMaxQty' };
  }

  if (!Array.isArray(input.options) || input.options.length === 0) {
    return { valid: false, errorKey: 'err.optionGroup.emptyOptions' };
  }

  const seenNames = new Set<string>();
  for (const opt of input.options) {
    const optName = typeof opt.name === 'string' ? opt.name.trim() : '';
    if (!optName) {
      return { valid: false, errorKey: 'err.optionGroup.optionNameRequired' };
    }
    const lowerOpt = optName.toLowerCase();
    if (seenNames.has(lowerOpt)) {
      return {
        valid: false,
        errorKey: 'err.optionGroup.duplicateOption',
        errorVars: { name: optName }
      };
    }
    seenNames.add(lowerOpt);

    if (
      typeof opt.priceDelta !== 'number' ||
      isNaN(opt.priceDelta) ||
      !Number.isInteger(opt.priceDelta) ||
      opt.priceDelta < 0
    ) {
      return { valid: false, errorKey: 'err.optionGroup.invalidDelta' };
    }

    if (
      opt.maxQty !== undefined &&
      (typeof opt.maxQty !== 'number' ||
        isNaN(opt.maxQty) ||
        !Number.isInteger(opt.maxQty) ||
        opt.maxQty < 1)
    ) {
      return { valid: false, errorKey: 'err.optionGroup.invalidMaxQty' };
    }

    if (
      opt.stockPerUnit !== undefined &&
      (typeof opt.stockPerUnit !== 'number' ||
        isNaN(opt.stockPerUnit) ||
        !Number.isInteger(opt.stockPerUnit) ||
        opt.stockPerUnit < 1)
    ) {
      return { valid: false, errorKey: 'err.optionGroup.invalidStockPerUnit' };
    }
  }

  return { valid: true };
}

export function getItemOptionGroups(
  item: PosItem,
  optionGroups: PosOptionGroup[]
): PosOptionGroup[] {
  if (!Array.isArray(item.optionGroupIds) || item.optionGroupIds.length === 0) {
    return [];
  }
  const byId = new Map(optionGroups.map((g) => [g.id, g]));
  const result: PosOptionGroup[] = [];
  for (const id of item.optionGroupIds) {
    const g = byId.get(id);
    if (g && g.options.length > 0) result.push(g);
  }
  return result;
}

export function normalizeOptionSelections(
  input: Array<PosOptionSelection | string> | undefined
): PosOptionSelection[] {
  if (!Array.isArray(input) || input.length === 0) return [];
  const qtyMap = new Map<string, number>();
  for (const entry of input) {
    if (typeof entry === 'string') {
      if (!entry) continue;
      qtyMap.set(entry, (qtyMap.get(entry) || 0) + 1);
    } else if (entry && typeof entry.optionId === 'string' && entry.optionId) {
      const q = Number(entry.qty);
      if (q > 0) {
        qtyMap.set(entry.optionId, (qtyMap.get(entry.optionId) || 0) + q);
      }
    }
  }
  return Array.from(qtyMap.entries())
    .map(([optionId, qty]) => ({ optionId, qty }))
    .sort((a, b) => a.optionId.localeCompare(b.optionId));
}

export function buildCartLineKey(
  itemId: string,
  selections: Array<PosOptionSelection | string> | undefined,
  note?: string
): string {
  const normalized = normalizeOptionSelections(selections);
  const optPart = normalized
    .map((s) => (s.qty === 1 ? s.optionId : `${s.optionId}*${s.qty}`))
    .join(',');
  const trimmedNote = typeof note === 'string' ? note.trim() : '';
  const notePart = trimmedNote ? `::note:${trimmedNote}` : '';
  if (!optPart && !notePart) return itemId;
  return `${itemId}::${optPart}${notePart}`;
}

export interface GroupPricingBreakdown {
  groupId: string;
  totalUnits: number;
  freeUnitsUsed: number;
  extraUnits: number;
  extraFee: number;
  deltaSum: number;
  groupTotal: number;
}

export function computeGroupPricing(
  group: PosOptionGroup,
  pickedEntries: Array<{ option: PosOptionChoice; qty: number }>
): GroupPricingBreakdown {
  const totalUnits = pickedEntries.reduce((sum, e) => sum + e.qty, 0);
  const freeAllowance = Math.max(0, group.freeAllowance ?? 0);
  const extraUnitPrice = Math.max(0, group.extraUnitPrice ?? 0);
  const freeUnitsUsed = Math.min(totalUnits, freeAllowance);
  const extraUnits = Math.max(0, totalUnits - freeAllowance);
  const deltaSum = pickedEntries.reduce((sum, e) => sum + e.qty * e.option.priceDelta, 0);
  const extraFee = extraUnits * extraUnitPrice;
  return {
    groupId: group.id,
    totalUnits,
    freeUnitsUsed,
    extraUnits,
    extraFee,
    deltaSum,
    groupTotal: deltaSum + extraFee
  };
}

export type ResolveOrderLineResult =
  | {
      ok: true;
      unitPrice: number;
      selectedOptions: Array<PosOptionChoice & { qty: number }>;
      orderLineOptions: PosOrderLineOption[];
      normalizedSelections: PosOptionSelection[];
      sortedOptionIds: string[];
      groupBreakdowns: GroupPricingBreakdown[];
      lineSignature: string;
      description: string;
      note?: string;
    }
  | {
      ok: false;
      errorKey: string;
      errorVars?: Record<string, string | number>;
    };

export function resolveOrderLineOptions(
  item: PosItem,
  selectionsInput: Array<PosOptionSelection | string> | undefined,
  optionGroups: PosOptionGroup[],
  qty: number,
  note?: string
): ResolveOrderLineResult {
  const attachedGroups = getItemOptionGroups(item, optionGroups);
  const normalizedInput = normalizeOptionSelections(selectionsInput);
  const trimmedNote = typeof note === 'string' && note.trim() ? note.trim() : undefined;

  const optLookup = new Map<string, { group: PosOptionGroup; option: PosOptionChoice }>();
  for (const g of attachedGroups) {
    for (const o of g.options) {
      optLookup.set(o.id, { group: g, option: o });
    }
  }

  const pickedByGroup = new Map<string, Array<{ option: PosOptionChoice; qty: number }>>();
  const pickedQtyByOptId = new Map<string, number>();

  for (const sel of normalizedInput) {
    if (!Number.isInteger(sel.qty) || sel.qty <= 0) {
      return { ok: false, errorKey: 'err.pos.invalidQuantity' };
    }
    const found = optLookup.get(sel.optionId);
    if (!found || !found.option.available) {
      return {
        ok: false,
        errorKey: 'err.pos.optionUnavailable',
        errorVars: { item: item.name }
      };
    }

    const { group, option } = found;
    if (!group.allowQuantity && sel.qty > 1) {
      return {
        ok: false,
        errorKey: 'err.pos.optionQtyNotAllowed',
        errorVars: { option: option.name }
      };
    }
    if (group.allowQuantity && option.maxQty && sel.qty > option.maxQty) {
      return {
        ok: false,
        errorKey: 'err.pos.optionMaxQtyExceeded',
        errorVars: { option: option.name, max: option.maxQty }
      };
    }

    pickedQtyByOptId.set(sel.optionId, sel.qty);
    const list = pickedByGroup.get(group.id) || [];
    list.push({ option, qty: sel.qty });
    pickedByGroup.set(group.id, list);
  }

  const groupBreakdowns: GroupPricingBreakdown[] = [];
  let totalOptionPrice = 0;

  for (const g of attachedGroups) {
    const entries = pickedByGroup.get(g.id) || [];
    const distinctCount = entries.length;
    const totalGroupUnits = entries.reduce((sum, e) => sum + e.qty, 0);

    if (g.selectionMode === 'single' && distinctCount > 1) {
      return {
        ok: false,
        errorKey: 'err.pos.optionSingleOnly',
        errorVars: { group: g.name }
      };
    }
    if (g.required && totalGroupUnits === 0) {
      return {
        ok: false,
        errorKey: 'err.pos.optionRequired',
        errorVars: { item: item.name, group: g.name }
      };
    }
    if (g.maxTotalQty && totalGroupUnits > g.maxTotalQty) {
      return {
        ok: false,
        errorKey: 'err.pos.optionGroupMaxExceeded',
        errorVars: { group: g.name, max: g.maxTotalQty }
      };
    }

    const breakdown = computeGroupPricing(g, entries);
    groupBreakdowns.push(breakdown);
    totalOptionPrice += breakdown.groupTotal;
  }

  const orderedSelected: Array<PosOptionChoice & { qty: number }> = [];
  const orderLineOptions: PosOrderLineOption[] = [];

  for (const g of attachedGroups) {
    for (const o of g.options) {
      const selQty = pickedQtyByOptId.get(o.id);
      if (selQty && selQty > 0) {
        orderedSelected.push({ ...o, qty: selQty });
        orderLineOptions.push({
          optionId: o.id,
          name: o.name,
          qty: selQty,
          priceDelta: o.priceDelta,
          ...(o.linkedItemId ? { linkedItemId: o.linkedItemId } : {}),
          ...(o.linkedItemId ? { stockUnitsDeducted: selQty * (o.stockPerUnit ?? 1) } : {})
        });
      }
    }
  }

  const unitPrice = item.price + totalOptionPrice;
  const normalizedSelections = orderedSelected
    .map((o) => ({ optionId: o.id, qty: o.qty }))
    .sort((a, b) => a.optionId.localeCompare(b.optionId));
  const sortedOptionIds = normalizedSelections.map((s) => s.optionId);
  const lineSignature = buildCartLineKey(item.id, normalizedSelections, trimmedNote);

  const optionLabels = orderedSelected.map((o) => (o.qty > 1 ? `${o.qty}x ${o.name}` : o.name));
  const baseDesc =
    optionLabels.length > 0
      ? `${qty}x ${item.name} (${optionLabels.join(', ')})`
      : `${qty}x ${item.name}`;
  const description = trimmedNote ? `${baseDesc} [${trimmedNote}]` : baseDesc;

  return {
    ok: true,
    unitPrice,
    selectedOptions: orderedSelected,
    orderLineOptions,
    normalizedSelections,
    sortedOptionIds,
    groupBreakdowns,
    lineSignature,
    description,
    note: trimmedNote
  };
}

export function collectOrderStockDemand(
  items: PosItem[],
  optionGroups: PosOptionGroup[],
  lines: Array<{
    itemId: string;
    qty: number;
    selectedOptions?: PosOptionSelection[];
    selectedOptionIds?: string[];
    note?: string;
  }>
):
  | { ok: true; demandByItem: Map<string, number> }
  | { ok: false; errorKey: string; errorVars?: Record<string, string | number> } {
  const itemById = new Map(items.map((p) => [p.id, p]));
  const demandByItem = new Map<string, number>();

  for (const line of lines) {
    const qty = Number(line.qty) || 0;
    if (qty <= 0) continue;
    const item = itemById.get(line.itemId);
    if (!item) {
      return { ok: false, errorKey: 'err.menu.notFound' };
    }

    if (item.trackStock) {
      demandByItem.set(item.id, (demandByItem.get(item.id) || 0) + qty);
    }

    const resolved = resolveOrderLineOptions(
      item,
      line.selectedOptions ?? line.selectedOptionIds,
      optionGroups,
      qty,
      line.note
    );
    if (!resolved.ok) {
      return { ok: false, errorKey: resolved.errorKey, errorVars: resolved.errorVars };
    }

    for (const opt of resolved.selectedOptions) {
      if (!opt.linkedItemId) continue;
      const linkedItem = itemById.get(opt.linkedItemId);
      if (!linkedItem) continue;
      if (linkedItem.available === false) {
        return {
          ok: false,
          errorKey: 'err.pos.optionUnavailable',
          errorVars: { item: item.name }
        };
      }
      if (linkedItem.trackStock) {
        const unitsNeeded = qty * opt.qty * (opt.stockPerUnit ?? 1);
        demandByItem.set(
          linkedItem.id,
          (demandByItem.get(linkedItem.id) || 0) + unitsNeeded
        );
      }
    }
  }

  return { ok: true, demandByItem };
}
