// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HMSProvider, useHMS } from '../src/context/HMSContext';
import { LanguageProvider } from '../src/i18n/LanguageContext';
import { RestaurantPOS } from '../src/components/RestaurantPOS';
import {
  Branch,
  Guest,
  HotelConfig,
  PosItem,
  PosOptionGroup,
  Reservation,
  Room,
  RoomType,
  StaffUser,
  StockMovement
} from '../src/types/hms';
import { DEFAULT_CANCELLATION_POLICY } from '../src/utils/cancellationPolicy';
import { validatePosItem } from '../src/utils/posItems';
import { resolveOrderLineOptions, validatePosOptionGroup } from '../src/utils/posOptions';
import { getStockLevel } from '../src/utils/stock';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PREFIX = 'hms_v2';
const BUSINESS_DATE = '2026-11-10';

const BRANCH_1: Branch = {
  id: 'branch-1',
  name: 'Main Branch',
  city: 'Buea',
  address: 'Molyko',
  phone: '+237 600000000',
  isActive: true
};

const MANAGER_USER: StaffUser = {
  id: 'usr-mgr-1',
  name: 'Test Manager',
  username: 'manager',
  role: 'manager',
  branchId: 'branch-1',
  title: 'General Manager',
  email: 'manager@hotel.test',
  phone: '+237 600000001',
  isActive: true,
  avatar: '',
  description: 'Manager'
};

const FRONT_DESK_USER: StaffUser = {
  id: 'usr-fd-1',
  name: 'Claire Front Desk',
  username: 'frontdesk',
  role: 'front_desk',
  branchId: 'branch-1',
  title: 'Front Desk Agent',
  email: 'fd@hotel.test',
  phone: '+237 600000002',
  isActive: true,
  avatar: '',
  description: 'Front Desk'
};

const ROOM_TYPE: RoomType = {
  id: 'rt-std',
  name: 'Standard',
  code: 'STD',
  basePrice: 25000,
  maxCapacity: 2,
  bedType: 'Queen',
  description: 'Standard room',
  amenities: [],
  isActive: true
};

const BASE_CONFIG: HotelConfig = {
  name: 'Test Hotel',
  tagline: '',
  city: 'Buea',
  address: 'Molyko',
  phone: '+237 600000000',
  email: 'info@hotel.test',
  taxId: '',
  registryNumber: '',
  defaultCurrency: 'FCFA',
  defaultLanguage: 'en',
  usdExchangeRate: 600,
  checkInTime: '14:00',
  checkOutTime: '12:00',
  cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  taxSettings: { enabled: false, label: 'VAT', ratePercent: 0 },
  timeZone: 'Africa/Douala',
  checkOutReminderMinutes: 30,
  autoCheckOut: 'settled_only',
  nightAuditReminderTime: '04:00',
  autoNoShow: { enabled: true, afterDays: 0, cutoffTime: '23:59' }
};

function makeRoom(): Room {
  return {
    id: 'room-101',
    branchId: 'branch-1',
    roomNumber: '101',
    floor: 1,
    roomTypeId: 'rt-std',
    status: 'occupied',
    currentReservationId: 'res-1',
    pricePerNight: 25000,
    isActive: true
  };
}

function makeGuest(): Guest {
  return {
    id: 'gst-1',
    fullName: 'Alice Guest',
    phone: '+237 670000000',
    email: 'alice@example.com',
    idCardNumber: 'CM-123456',
    nationality: 'Cameroonian',
    vipTier: 'Standard',
    notes: '',
    totalVisits: 1,
    totalSpent: 0,
    createdAt: BUSINESS_DATE
  };
}

function makeReservation(): Reservation {
  return {
    id: 'res-1',
    branchId: 'branch-1',
    bookingCode: 'BK-101-1111',
    roomId: 'room-101',
    roomNumber: '101',
    roomTypeId: 'rt-std',
    guestId: 'gst-1',
    guestName: 'Alice Guest',
    guestPhone: '+237 670000000',
    checkInDate: BUSINESS_DATE,
    checkOutDate: '2026-11-12',
    adults: 1,
    children: 0,
    nightlyRate: 25000,
    totalNights: 2,
    totalAmount: 50000,
    amountPaid: 0,
    paymentStatus: 'unpaid',
    bookingStatus: 'checked_in',
    paymentMethod: 'cash',
    source: 'Direct Website',
    rateType: 'flexible',
    createdAt: `${BUSINESS_DATE} 10:00`
  };
}

const SWALLOW_GROUP: PosOptionGroup = {
  id: 'og-swallow',
  name: 'Swallow Side',
  selectionMode: 'single',
  required: true,
  options: [
    { id: 'opt-fufu', name: 'Water Fufu', priceDelta: 0, available: true },
    { id: 'opt-garri', name: 'Garri', priceDelta: 0, available: true }
  ]
};

const EXTRAS_GROUP: PosOptionGroup = {
  id: 'og-extras',
  name: 'Breakfast Extras',
  selectionMode: 'multiple',
  required: false,
  options: [
    { id: 'opt-eggs', name: 'Fried Eggs', priceDelta: 1000, available: true },
    { id: 'opt-sausage', name: 'Grilled Sausage', priceDelta: 1500, available: true },
    { id: 'opt-bacon', name: 'Crispy Bacon', priceDelta: 2000, available: false }
  ]
};

const ERU_ITEM: PosItem = {
  id: 'pos-eru',
  name: 'Eru',
  category: 'Meals',
  price: 5500,
  available: true,
  isActive: true,
  trackStock: true,
  lowStockThreshold: 2,
  unit: 'plate',
  optionGroupIds: ['og-swallow']
};

const BREAD_TEA_ITEM: PosItem = {
  id: 'pos-bread-tea',
  name: 'Complimentary Bread & Tea',
  category: 'Breakfast',
  price: 0,
  isComplimentary: true,
  available: true,
  isActive: true,
  optionGroupIds: ['og-extras']
};

const BUFFET_ITEM: PosItem = {
  id: 'pos-buffet',
  name: 'Continental Buffet Breakfast',
  category: 'Breakfast',
  price: 5000,
  available: true,
  isActive: true
};

function seedStorage(opts: {
  posItems?: PosItem[];
  posOptionGroups?: PosOptionGroup[];
  stockMovements?: StockMovement[];
  user?: StaffUser;
} = {}) {
  localStorage.setItem(`${PREFIX}_config`, JSON.stringify(BASE_CONFIG));
  localStorage.setItem(`${PREFIX}_branches`, JSON.stringify([BRANCH_1]));
  localStorage.setItem(`${PREFIX}_active_branch`, 'branch-1');
  localStorage.setItem(
    `${PREFIX}_branch_business_dates`,
    JSON.stringify({ 'branch-1': BUSINESS_DATE })
  );
  localStorage.setItem(`${PREFIX}_room_types`, JSON.stringify([ROOM_TYPE]));
  localStorage.setItem(`${PREFIX}_rooms`, JSON.stringify([makeRoom()]));
  localStorage.setItem(`${PREFIX}_guests`, JSON.stringify([makeGuest()]));
  localStorage.setItem(`${PREFIX}_reservations`, JSON.stringify([makeReservation()]));
  localStorage.setItem(`${PREFIX}_transactions`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_maintenance`, JSON.stringify([]));
  localStorage.setItem(
    `${PREFIX}_pos_items`,
    JSON.stringify(opts.posItems ?? [ERU_ITEM, BREAD_TEA_ITEM, BUFFET_ITEM])
  );
  localStorage.setItem(
    `${PREFIX}_pos_option_groups`,
    JSON.stringify(opts.posOptionGroups ?? [SWALLOW_GROUP, EXTRAS_GROUP])
  );
  localStorage.setItem(`${PREFIX}_stock_movements`, JSON.stringify(opts.stockMovements ?? []));
  localStorage.setItem(`${PREFIX}_audits`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_staff_users`, JSON.stringify([MANAGER_USER, FRONT_DESK_USER]));
  localStorage.setItem(`${PREFIX}_staff_activity_log`, JSON.stringify([]));
  sessionStorage.setItem(`${PREFIX}_user`, JSON.stringify(opts.user ?? MANAGER_USER));
}

describe('POS Option Helpers (unit)', () => {
  it('allows 0 FCFA price only when isComplimentary is true', () => {
    expect(
      validatePosItem({ name: 'Bread & Tea', category: 'Breakfast', price: 0 }, []).valid
    ).toBe(false);
    expect(
      validatePosItem(
        { name: 'Bread & Tea', category: 'Breakfast', price: 0, isComplimentary: true },
        []
      ).valid
    ).toBe(true);
  });

  it('validates option group fields and rejects duplicates or negative deltas', () => {
    expect(
      validatePosOptionGroup(
        {
          name: 'Swallow Side',
          selectionMode: 'single',
          required: true,
          options: [{ name: 'Fufu', priceDelta: 0, available: true }]
        },
        [SWALLOW_GROUP]
      ).valid
    ).toBe(false);

    expect(
      validatePosOptionGroup(
        {
          name: 'Soup Choice',
          selectionMode: 'single',
          required: true,
          options: [{ name: 'Egusi', priceDelta: -50, available: true }]
        },
        []
      ).valid
    ).toBe(false);
  });

  it('resolves unit prices, required checks, and unavailable options', () => {
    const missingReq = resolveOrderLineOptions(ERU_ITEM, [], [SWALLOW_GROUP], 1);
    expect(missingReq.ok).toBe(false);

    const validEru = resolveOrderLineOptions(ERU_ITEM, ['opt-garri'], [SWALLOW_GROUP], 2);
    expect(validEru.ok).toBe(true);
    if (validEru.ok) {
      expect(validEru.unitPrice).toBe(5500);
      expect(validEru.description).toBe('2x Eru (Garri)');
    }

    const withUnavailable = resolveOrderLineOptions(
      BREAD_TEA_ITEM,
      ['opt-bacon'],
      [EXTRAS_GROUP],
      1
    );
    expect(withUnavailable.ok).toBe(false);

    const breadPlusEggs = resolveOrderLineOptions(
      BREAD_TEA_ITEM,
      ['opt-eggs', 'opt-sausage'],
      [EXTRAS_GROUP],
      1
    );
    expect(breadPlusEggs.ok).toBe(true);
    if (breadPlusEggs.ok) {
      expect(breadPlusEggs.unitPrice).toBe(2500);
      expect(breadPlusEggs.description).toBe(
        '1x Complimentary Bread & Tea (Fried Eggs, Grilled Sausage)'
      );
    }
  });
});

type HMSValue = ReturnType<typeof useHMS>;

describe('POS Option Groups & Complimentary Meals E2E', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function mountHMS(): { getCtx: () => HMSValue } {
    let ctxRef!: HMSValue;
    const Harness: React.FC = () => {
      ctxRef = useHMS();
      return null;
    };
    act(() => {
      root.render(
        <HMSProvider>
          <LanguageProvider>
            <Harness />
          </LanguageProvider>
        </HMSProvider>
      );
    });
    return { getCtx: () => ctxRef };
  }

  it('bills complimentary 0 FCFA base + paid extras accurately and preserves unpaid status at 0 FCFA', () => {
    seedStorage();
    const { getCtx } = mountHMS();

    // 1) Complimentary Bread & Tea with NO extras -> 0 FCFA
    let res!: ReturnType<HMSValue['processPosOrder']>;
    act(() => {
      res = getCtx().processPosOrder({
        lines: [{ itemId: 'pos-bread-tea', qty: 1, selectedOptionIds: [] }],
        mode: 'room',
        reservationId: 'res-1'
      });
    });
    expect(res.success).toBe(true);
    expect(getCtx().reservations[0].totalAmount).toBe(50000);
    expect(getCtx().reservations[0].paymentStatus).toBe('unpaid');
    expect(getCtx().transactions[0].amount).toBe(0);

    // 2) Complimentary Bread & Tea + Fried Eggs (1000 FCFA) -> +1000 FCFA on room folio
    act(() => {
      res = getCtx().processPosOrder({
        lines: [{ itemId: 'pos-bread-tea', qty: 2, selectedOptionIds: ['opt-eggs'] }],
        mode: 'room',
        reservationId: 'res-1'
      });
    });
    expect(res.success).toBe(true);
    expect(getCtx().reservations[0].totalAmount).toBe(52000);
    expect(getCtx().transactions[0].amount).toBe(2000);
    expect(getCtx().transactions[0].description).toContain(
      '2x Complimentary Bread & Tea (Fried Eggs)'
    );
  });

  it('orders same dish with different sides in one ticket and deducts combined tracked stock', () => {
    seedStorage({
      stockMovements: [
        {
          id: 'sm-open',
          branchId: 'branch-1',
          itemId: 'pos-eru',
          type: 'opening',
          quantity: 5,
          createdAt: `${BUSINESS_DATE} 08:00`,
          recordedBy: 'Test Manager'
        }
      ]
    });
    const { getCtx } = mountHMS();

    // Refuses missing required option
    let failRes!: ReturnType<HMSValue['processPosOrder']>;
    act(() => {
      failRes = getCtx().processPosOrder({
        lines: [{ itemId: 'pos-eru', qty: 1, selectedOptionIds: [] }],
        mode: 'direct',
        paymentMethod: 'cash'
      });
    });
    expect(failRes.success).toBe(false);

    // Orders 1x Eru (Water Fufu) + 2x Eru (Garri) -> 3 total deducted from Eru stock
    let okRes!: ReturnType<HMSValue['processPosOrder']>;
    act(() => {
      okRes = getCtx().processPosOrder({
        lines: [
          { itemId: 'pos-eru', qty: 1, selectedOptionIds: ['opt-fufu'] },
          { itemId: 'pos-eru', qty: 2, selectedOptionIds: ['opt-garri'] }
        ],
        mode: 'room',
        reservationId: 'res-1'
      });
    });
    expect(okRes.success).toBe(true);
    expect(getCtx().reservations[0].totalAmount).toBe(50000 + 5500 * 3);
    expect(getCtx().transactions[0].description).toContain('1x Eru (Water Fufu)');
    expect(getCtx().transactions[0].description).toContain('2x Eru (Garri)');
    expect(getStockLevel(getCtx().stockMovements, 'pos-eru', 'branch-1')).toBe(2);
  });

  it('creates reusable option groups, attaches to dishes, and prunes links on delete', () => {
    seedStorage({ user: MANAGER_USER });
    const { getCtx } = mountHMS();

    let created!: ReturnType<HMSValue['addPosOptionGroup']>;
    act(() => {
      created = getCtx().addPosOptionGroup({
        name: 'Spice Level',
        selectionMode: 'single',
        required: false,
        options: [
          { name: 'Mild', priceDelta: 0, available: true },
          { name: 'Extra Pepper', priceDelta: 200, available: true }
        ]
      });
    });
    expect(created.success).toBe(true);
    const gid = created.group!.id;

    let itemRes!: ReturnType<HMSValue['addPosItem']>;
    act(() => {
      itemRes = getCtx().addPosItem({
        name: 'Pepper Soup',
        category: 'Meals',
        price: 4000,
        available: true,
        optionGroupIds: [gid]
      });
    });
    expect(itemRes.success).toBe(true);
    expect(itemRes.item?.optionGroupIds).toEqual([gid]);

    act(() => {
      getCtx().deletePosOptionGroup(gid);
    });
    const updatedItem = getCtx().posItems.find((i) => i.id === itemRes.item!.id);
    expect(updatedItem?.optionGroupIds).toBeUndefined();
  });

  it('prevents front_desk from flipping isComplimentary on existing items', () => {
    seedStorage({ user: FRONT_DESK_USER });
    const { getCtx } = mountHMS();

    let res!: ReturnType<HMSValue['updatePosItem']>;
    act(() => {
      res = getCtx().updatePosItem('pos-buffet', { isComplimentary: true, price: 0 });
    });
    expect(res.success).toBe(false);
  });

  it('RestaurantPOS keeps 1-click speed for buffet breakfast and opens modal for Eru & complimentary bread', () => {
    seedStorage({
      stockMovements: [
        {
          id: 'sm-open-eru',
          branchId: 'branch-1',
          itemId: 'pos-eru',
          type: 'opening',
          quantity: 10,
          createdAt: `${BUSINESS_DATE} 08:00`,
          recordedBy: 'Test Manager'
        }
      ]
    });

    act(() => {
      root.render(
        <HMSProvider>
          <LanguageProvider>
            <RestaurantPOS />
          </LanguageProvider>
        </HMSProvider>
      );
    });

    const findHeadingCard = (title: string) => {
      const headings = Array.from(container.querySelectorAll('h4'));
      const h = headings.find((el) => el.textContent?.trim() === title);
      return h?.closest('div.group') as HTMLElement | null;
    };

    const normText = () => (container.textContent || '').replace(/[\u202f\u00a0]/g, ' ');

    // 1) Buffet Breakfast has no option groups -> 1 click adds straight to ticket, no modal
    const buffetCard = findHeadingCard('Continental Buffet Breakfast');
    expect(buffetCard).not.toBeNull();
    act(() => {
      buffetCard!.click();
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(normText()).toContain('5 000 FCFA');

    // 2) Eru has required Swallow Side -> opens dialog, disabled until Garri clicked
    const eruCard = findHeadingCard('Eru');
    expect(eruCard).not.toBeNull();
    act(() => {
      eruCard!.click();
    });
    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    const confirmBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Add to ticket')
    ) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    const garriBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Garri')
    ) as HTMLButtonElement;
    act(() => {
      garriBtn.click();
    });
    expect(confirmBtn.disabled).toBe(false);
    act(() => {
      confirmBtn.click();
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(normText()).toContain('Garri');
    expect(normText()).toContain('10 500 FCFA');

    // 3) Complimentary Bread & Tea -> optional Fried Eggs (+1 000 FCFA)
    const breadCard = findHeadingCard('Complimentary Bread & Tea');
    expect(breadCard).not.toBeNull();
    act(() => {
      breadCard!.click();
    });
    const breadDialog = container.querySelector('[role="dialog"]');
    expect(breadDialog).not.toBeNull();
    const eggsBtn = Array.from(breadDialog!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Fried Eggs')
    ) as HTMLButtonElement;
    act(() => {
      eggsBtn.click();
    });
    const breadConfirm = Array.from(breadDialog!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Add to ticket')
    ) as HTMLButtonElement;
    expect(breadConfirm.disabled).toBe(false);
    act(() => {
      breadConfirm.click();
    });
    expect(normText()).toContain('Fried Eggs');
    expect(normText()).toContain('11 500 FCFA');
  });
});

describe('Scalable POS: Option Quantities, Free Allowances, Linked Stock, Notes & Order History', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function mountHMS(): { getCtx: () => HMSValue } {
    let ctxRef!: HMSValue;
    const Harness: React.FC = () => {
      ctxRef = useHMS();
      return null;
    };
    act(() => {
      root.render(
        <HMSProvider>
          <LanguageProvider>
            <Harness />
          </LanguageProvider>
        </HMSProvider>
      );
    });
    return { getCtx: () => ctxRef };
  }

  it('prices multiple add-on quantities (2x Bread) and group free allowances + extra portions accurately (unit)', () => {
    const swallowQtyGroup: PosOptionGroup = {
      id: 'og-swallow-qty',
      name: 'Swallow Side',
      selectionMode: 'multiple',
      required: true,
      allowQuantity: true,
      freeAllowance: 1,
      extraUnitPrice: 500,
      maxTotalQty: 4,
      options: [
        { id: 'opt-fufu', name: 'Water Fufu', priceDelta: 0, available: true },
        { id: 'opt-garri', name: 'Garri', priceDelta: 0, available: true }
      ]
    };

    const breadAddonGroup: PosOptionGroup = {
      id: 'og-bread-addon',
      name: 'Plate Add-Ons',
      selectionMode: 'multiple',
      required: false,
      allowQuantity: true,
      freeAllowance: 0,
      extraUnitPrice: 0,
      options: [{ id: 'opt-bread', name: 'Bread', priceDelta: 100, available: true, maxQty: 5 }]
    };

    const dodoEgg: PosItem = {
      id: 'pos-dodo-egg',
      name: 'Dodo & Egg',
      category: 'Breakfast',
      price: 1500,
      available: true,
      optionGroupIds: ['og-bread-addon']
    };

    // 1x Dodo & Egg + 2x Bread (100 FCFA each) -> 1700 FCFA
    const dodoRes = resolveOrderLineOptions(
      dodoEgg,
      [{ optionId: 'opt-bread', qty: 2 }],
      [breadAddonGroup],
      1,
      'No pepper'
    );
    expect(dodoRes.ok).toBe(true);
    if (dodoRes.ok) {
      expect(dodoRes.unitPrice).toBe(1700);
      expect(dodoRes.description).toBe('1x Dodo & Egg (2x Bread) [No pepper]');
    }

    // 1x Water Fufu -> 0 extra; 2x Water Fufu -> +500; 1x Fufu + 1x Garri -> +500; 3x Fufu -> +1000
    const eruQtyItem: PosItem = { ...ERU_ITEM, optionGroupIds: ['og-swallow-qty'] };
    const oneFufu = resolveOrderLineOptions(eruQtyItem, [{ optionId: 'opt-fufu', qty: 1 }], [swallowQtyGroup], 1);
    expect(oneFufu.ok && oneFufu.unitPrice).toBe(5500);

    const twoFufu = resolveOrderLineOptions(eruQtyItem, [{ optionId: 'opt-fufu', qty: 2 }], [swallowQtyGroup], 1);
    expect(twoFufu.ok && twoFufu.unitPrice).toBe(6000);

    const fufuPlusGarri = resolveOrderLineOptions(
      eruQtyItem,
      [
        { optionId: 'opt-fufu', qty: 1 },
        { optionId: 'opt-garri', qty: 1 }
      ],
      [swallowQtyGroup],
      1
    );
    expect(fufuPlusGarri.ok && fufuPlusGarri.unitPrice).toBe(6000);
    if (fufuPlusGarri.ok) {
      expect(fufuPlusGarri.description).toBe('1x Eru (Water Fufu, Garri)');
    }

    const overMax = resolveOrderLineOptions(eruQtyItem, [{ optionId: 'opt-fufu', qty: 5 }], [swallowQtyGroup], 1);
    expect(overMax.ok).toBe(false);

    // Rejects qty > 1 when group.allowQuantity is false
    const notAllowed = resolveOrderLineOptions(ERU_ITEM, [{ optionId: 'opt-fufu', qty: 2 }], [SWALLOW_GROUP], 1);
    expect(notAllowed.ok).toBe(false);
  });

  it('deducts linked inventory stock for add-ons, blocks oversell, records PosOrder history, and restores stock on manager void', () => {
    const breadStockItem: PosItem = {
      id: 'pos-bread-stock',
      name: 'Bread Loaf',
      category: 'Breakfast',
      price: 100,
      available: true,
      isActive: true,
      trackStock: true,
      lowStockThreshold: 2,
      unit: 'loaf'
    };

    const breadAddonGroup: PosOptionGroup = {
      id: 'og-bread-linked',
      name: 'Bread Add-Ons',
      selectionMode: 'multiple',
      required: false,
      allowQuantity: true,
      freeAllowance: 0,
      extraUnitPrice: 0,
      options: [
        {
          id: 'opt-bread',
          name: 'Bread',
          priceDelta: 100,
          available: true,
          linkedItemId: 'pos-bread-stock',
          stockPerUnit: 1
        }
      ]
    };

    const dodoEgg: PosItem = {
      id: 'pos-dodo-egg',
      name: 'Dodo & Egg',
      category: 'Breakfast',
      price: 1500,
      available: true,
      isActive: true,
      optionGroupIds: ['og-bread-linked']
    };

    seedStorage({
      posItems: [dodoEgg, breadStockItem],
      posOptionGroups: [breadAddonGroup],
      stockMovements: [
        {
          id: 'sm-bread-open',
          branchId: 'branch-1',
          itemId: 'pos-bread-stock',
          type: 'opening',
          quantity: 3,
          createdAt: `${BUSINESS_DATE} 08:00`,
          recordedBy: 'Test Manager'
        }
      ],
      user: FRONT_DESK_USER
    });

    const { getCtx } = mountHMS();

    // 1) 1x Dodo & Egg with 2x Bread -> 1,700 FCFA, Dine-In Table 4, deducts 2 Bread (leaving 1)
    let orderRes!: ReturnType<HMSValue['processPosOrder']>;
    act(() => {
      orderRes = getCtx().processPosOrder({
        lines: [
          {
            itemId: 'pos-dodo-egg',
            qty: 1,
            selectedOptions: [{ optionId: 'opt-bread', qty: 2 }],
            note: 'No pepper'
          }
        ],
        mode: 'direct',
        serviceType: 'dine_in',
        tableNumber: 'Table 4',
        paymentMethod: 'cash'
      });
    });
    expect(orderRes.success).toBe(true);
    expect(orderRes.order?.orderNumber).toBe('POS-1001');
    expect(orderRes.order?.subtotal).toBe(1700);
    expect(orderRes.order?.tableNumber).toBe('Table 4');
    expect(orderRes.order?.lines[0].note).toBe('No pepper');
    expect(getStockLevel(getCtx().stockMovements, 'pos-bread-stock', 'branch-1')).toBe(1);
    expect(getCtx().posOrders).toHaveLength(1);

    // 2) Attempting another 2x Bread when only 1 left is refused
    let oversellRes!: ReturnType<HMSValue['processPosOrder']>;
    act(() => {
      oversellRes = getCtx().processPosOrder({
        lines: [
          {
            itemId: 'pos-dodo-egg',
            qty: 1,
            selectedOptions: [{ optionId: 'opt-bread', qty: 2 }]
          }
        ],
        mode: 'direct',
        paymentMethod: 'cash'
      });
    });
    expect(oversellRes.success).toBe(false);
    expect(getStockLevel(getCtx().stockMovements, 'pos-bread-stock', 'branch-1')).toBe(1);

    // 3) Front desk cannot void POS order
    let fdVoid!: ReturnType<HMSValue['voidPosOrder']>;
    act(() => {
      fdVoid = getCtx().voidPosOrder(orderRes.order!.id, 'Mistake');
    });
    expect(fdVoid.success).toBe(false);

    // 4) Unmount & remount as Manager + void restores linked Bread stock back to 3
    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    sessionStorage.setItem(`${PREFIX}_user`, JSON.stringify(MANAGER_USER));
    const { getCtx: getMgrCtx } = mountHMS();
    expect(getMgrCtx().currentUser?.role).toBe('manager');
    let mgrVoid!: ReturnType<HMSValue['voidPosOrder']>;
    act(() => {
      mgrVoid = getMgrCtx().voidPosOrder(orderRes.order!.id, 'Guest cancelled order');
    });
    expect(mgrVoid).toEqual({ success: true });
    expect(getMgrCtx().posOrders[0].status).toBe('voided');
    expect(getStockLevel(getMgrCtx().stockMovements, 'pos-bread-stock', 'branch-1')).toBe(3);
  });

  it('RestaurantPOS UI allows 2x add-on on 1 plate, extra swallow pricing, notes, order history, and receipt', () => {
    const swallowQtyGroup: PosOptionGroup = {
      id: 'og-swallow',
      name: 'Swallow Side',
      selectionMode: 'multiple',
      required: true,
      allowQuantity: true,
      freeAllowance: 1,
      extraUnitPrice: 500,
      options: [
        { id: 'opt-fufu', name: 'Water Fufu', priceDelta: 0, available: true },
        { id: 'opt-garri', name: 'Garri', priceDelta: 0, available: true }
      ]
    };
    const breadAddonGroup: PosOptionGroup = {
      id: 'og-bread',
      name: 'Breakfast Extras',
      selectionMode: 'multiple',
      required: false,
      allowQuantity: true,
      freeAllowance: 0,
      extraUnitPrice: 0,
      options: [{ id: 'opt-bread', name: 'Bread', priceDelta: 100, available: true }]
    };
    const dodoItem: PosItem = {
      id: 'pos-dodo',
      name: 'Dodo & Egg',
      category: 'Breakfast',
      price: 1500,
      available: true,
      isActive: true,
      optionGroupIds: ['og-bread']
    };
    const eruQtyItem: PosItem = {
      id: 'pos-eru',
      name: 'Eru',
      category: 'Meals',
      price: 5500,
      available: true,
      isActive: true,
      optionGroupIds: ['og-swallow']
    };

    seedStorage({
      posItems: [dodoItem, eruQtyItem],
      posOptionGroups: [breadAddonGroup, swallowQtyGroup]
    });

    act(() => {
      root.render(
        <HMSProvider>
          <LanguageProvider>
            <RestaurantPOS />
          </LanguageProvider>
        </HMSProvider>
      );
    });

    const normText = () => (container.textContent || '').replace(/[\u202f\u00a0]/g, ' ');
    const findCard = (title: string) => {
      const h = Array.from(container.querySelectorAll('h4')).find(
        (el) => el.textContent?.trim() === title
      );
      return h?.closest('div.group') as HTMLElement | null;
    };

    // 1) Dodo & Egg -> 2x Bread (+200) + kitchen note -> 1 700 FCFA on 1 plate
    act(() => {
      findCard('Dodo & Egg')!.click();
    });
    const dodoDialog = container.querySelector('[role="dialog"]')!;
    const incBread = dodoDialog.querySelector('button[aria-label="Increase Bread"]') as HTMLButtonElement;
    act(() => {
      incBread.click();
    });
    act(() => {
      incBread.click();
    });
    const noteInput = dodoDialog.querySelector(
      'input[placeholder*="No pepper"]'
    ) as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
      setter.call(noteInput, 'No pepper');
      noteInput.dispatchEvent(new Event('input', { bubbles: true }));
      noteInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const addBtn = Array.from(dodoDialog.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Add to ticket')
    ) as HTMLButtonElement;
    act(() => {
      addBtn.click();
    });
    expect(normText()).toContain('2x Bread');
    expect(normText()).toContain('No pepper');
    expect(normText()).toContain('1 700 FCFA');

    // 2) Eru -> 2x Water Fufu (1 free + 1 extra @ +500) -> 6 000 FCFA, total 7 700 FCFA
    act(() => {
      findCard('Eru')!.click();
    });
    const eruDialog = container.querySelector('[role="dialog"]')!;
    const incFufu = eruDialog.querySelector('button[aria-label="Increase Water Fufu"]') as HTMLButtonElement;
    act(() => {
      incFufu.click();
    });
    act(() => {
      incFufu.click();
    });
    expect(normText()).toContain('1 included · 1 extra');
    const addEruBtn = Array.from(eruDialog.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Add to ticket')
    ) as HTMLButtonElement;
    act(() => {
      addEruBtn.click();
    });
    expect(normText()).toContain('2x Water Fufu');
    expect(normText()).toContain('7 700 FCFA');

    // 3) Switch to Direct Payment + Dine-In Table 4 and submit
    const directBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Direct Cash')
    ) as HTMLButtonElement;
    act(() => {
      directBtn.click();
    });
    const tableInput = container.querySelector(
      'input[placeholder*="Table 4"]'
    ) as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
      setter.call(tableInput, 'Table 4');
      tableInput.dispatchEvent(new Event('input', { bubbles: true }));
      tableInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const submitBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Process Direct Sale')
    ) as HTMLButtonElement;
    act(() => {
      submitBtn.click();
    });

    // 4) Open Order History and inspect printable POS Receipt
    const historyTab = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Order History')
    ) as HTMLButtonElement;
    act(() => {
      historyTab.click();
    });
    expect(normText()).toContain('POS-1001');
    expect(normText()).toContain('Table 4');

    const receiptBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Receipt'
    ) as HTMLButtonElement;
    act(() => {
      receiptBtn.click();
    });
    const receiptDialog = container.querySelector('[role="dialog"]');
    expect(receiptDialog).not.toBeNull();
    expect(normText()).toContain('RESTAURANT & BAR RECEIPT');
    expect(normText()).toContain('2x Bread');
    expect(normText()).toContain('7 700 FCFA');
  });
});

