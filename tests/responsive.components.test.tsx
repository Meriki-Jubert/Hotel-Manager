// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResponsiveTable, ResponsiveTableColumn } from '../src/components/ui/ResponsiveTable';
import { Navbar } from '../src/components/Navbar';
import { HMSProvider } from '../src/context/HMSContext';
import { LanguageProvider } from '../src/i18n/LanguageContext';
import { HotelClockProvider } from '../src/context/HotelClockContext';
import { en } from '../src/i18n/en';
import { Branch, HotelConfig, RoomType, StaffUser } from '../src/types/hms';
import { DEFAULT_CANCELLATION_POLICY } from '../src/utils/cancellationPolicy';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

interface SampleRow {
  rowUuid: string;
  guest: string;
  total: number;
}

const PREFIX = 'hms_v2';
const BUSINESS_DATE = '2026-11-10';

const BRANCH: Branch = {
  id: 'branch-1',
  name: 'Main Branch',
  city: 'Buea',
  address: 'Molyko',
  phone: '+237 600000000',
  isActive: true
};

const MANAGER_USER: StaffUser = {
  id: 'usr-mgr-1',
  name: 'Amadou Bello',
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
  name: 'Grand Sapphire Hotel',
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

function seedNavbarStorage() {
  localStorage.setItem('hms_lang', 'en');
  localStorage.setItem(`${PREFIX}_config`, JSON.stringify(BASE_CONFIG));
  localStorage.setItem(`${PREFIX}_branches`, JSON.stringify([BRANCH]));
  localStorage.setItem(`${PREFIX}_active_branch`, 'branch-1');
  localStorage.setItem(`${PREFIX}_branch_business_dates`, JSON.stringify({ 'branch-1': BUSINESS_DATE }));
  localStorage.setItem(`${PREFIX}_room_types`, JSON.stringify([ROOM_TYPE]));
  localStorage.setItem(`${PREFIX}_rooms`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_guests`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_reservations`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_transactions`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_maintenance`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_pos_items`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_audits`, JSON.stringify([]));
  localStorage.setItem(`${PREFIX}_staff_users`, JSON.stringify([MANAGER_USER]));
  localStorage.setItem(`${PREFIX}_staff_activity_log`, JSON.stringify([]));
  sessionStorage.setItem(`${PREFIX}_user`, JSON.stringify(MANAGER_USER));
}

function createMatchMediaController(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<(e: MediaQueryListEvent) => void>();

  const mock = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    onchange: null,
    addEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    addListener: (cb: (e: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeListener: (cb: (e: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    dispatchEvent: () => true
  }));

  const setMatches = (next: boolean) => {
    matches = next;
    const evt = { matches: next, media: '(min-width: 768px)' } as MediaQueryListEvent;
    listeners.forEach((cb) => cb(evt));
  };

  return { mock, setMatches };
}

let container: HTMLDivElement;
let root: Root;
const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  localStorage.clear();
  sessionStorage.clear();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: originalMatchMedia
  });
});

describe('Responsive UI components', () => {
  describe('ResponsiveTable', () => {
    const columns: ResponsiveTableColumn<SampleRow>[] = [
      { key: 'guest', header: 'Guest', render: (r) => <span>{r.guest}</span> },
      { key: 'total', header: 'Total', className: 'num', render: (r) => <span>{r.total}</span> }
    ];

    const sampleRows: SampleRow[] = [
      { rowUuid: 'key-alpha', guest: 'Alice', total: 50000 },
      { rowUuid: 'key-beta', guest: 'Bruno', total: 75000 }
    ];

    it('renders a table at wide viewports and switches to cards at narrow viewports', async () => {
      const mql = createMatchMediaController(true);
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: mql.mock
      });

      const rowKeySpy = vi.fn((r: SampleRow) => r.rowUuid);

      await act(async () => {
        root.render(
          <ResponsiveTable
            columns={columns}
            rows={sampleRows}
            rowKey={rowKeySpy}
            renderCard={(r) => (
              <div data-testid={`card-${r.rowUuid}`}>
                <span>{r.guest}</span>
                <span>{r.total}</span>
              </div>
            )}
            emptyState={<div data-testid="empty-state">No rows</div>}
          />
        );
      });

      expect(container.querySelector('table')).not.toBeNull();
      expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
      expect(container.querySelector('[data-testid="card-key-alpha"]')).toBeNull();
      expect(rowKeySpy).toHaveBeenCalledTimes(2);
      expect(rowKeySpy).toHaveBeenNthCalledWith(1, sampleRows[0]);
      expect(rowKeySpy).toHaveBeenNthCalledWith(2, sampleRows[1]);

      await act(async () => {
        mql.setMatches(false);
      });

      expect(container.querySelector('table')).toBeNull();
      expect(container.querySelector('[data-testid="card-key-alpha"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="card-key-beta"]')).not.toBeNull();
    });

    it('renders its emptyState when rows is empty and uses rowKey when rows exist at narrow width', async () => {
      const mql = createMatchMediaController(false);
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: mql.mock
      });

      const rowKeySpy = vi.fn((r: SampleRow) => r.rowUuid);

      await act(async () => {
        root.render(
          <ResponsiveTable
            columns={columns}
            rows={[]}
            rowKey={rowKeySpy}
            renderCard={(r) => <div data-testid={`card-${r.rowUuid}`}>{r.guest}</div>}
            emptyState={<div data-testid="empty-state">Nothing to display</div>}
          />
        );
      });

      expect(container.querySelector('table')).toBeNull();
      expect(container.querySelector('[data-testid="empty-state"]')?.textContent).toBe('Nothing to display');
      expect(rowKeySpy).not.toHaveBeenCalled();

      await act(async () => {
        root.render(
          <ResponsiveTable
            columns={columns}
            rows={sampleRows}
            rowKey={rowKeySpy}
            renderCard={(r) => <div data-testid={`card-${r.rowUuid}`}>{r.guest}</div>}
            emptyState={<div data-testid="empty-state">Nothing to display</div>}
          />
        );
      });

      expect(container.querySelector('[data-testid="empty-state"]')).toBeNull();
      expect(container.querySelector('[data-testid="card-key-alpha"]')).not.toBeNull();
      expect(container.querySelector('[data-testid="card-key-beta"]')).not.toBeNull();
      expect(rowKeySpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('Navbar mobile menu sheet', () => {
    it('opens the menu sheet, closes on Escape, and returns focus to the menu button', async () => {
      seedNavbarStorage();

      await act(async () => {
        root.render(
          <HMSProvider>
            <LanguageProvider>
              <HotelClockProvider>
                <Navbar onOpenCheckIn={vi.fn()} onOpenNightAudit={vi.fn()} />
              </HotelClockProvider>
            </LanguageProvider>
          </HMSProvider>
        );
      });

      const menuBtn = container.querySelector(
        `button[aria-label="${en['navbar.toggleNav']}"]`
      ) as HTMLButtonElement | null;
      expect(menuBtn).not.toBeNull();
      expect(menuBtn?.getAttribute('aria-expanded')).toBe('false');
      expect(container.querySelector('#navbar-mobile-sheet')).toBeNull();

      await act(async () => {
        menuBtn?.focus();
        menuBtn?.click();
      });

      const sheet = container.querySelector('#navbar-mobile-sheet');
      expect(sheet).not.toBeNull();
      expect(menuBtn?.getAttribute('aria-expanded')).toBe('true');
      expect(sheet?.textContent).toContain(en['navbar.sheetHotel']);
      expect(sheet?.textContent).toContain(en['navbar.sheetPreferences']);
      expect(sheet?.textContent).toContain(en['navbar.sheetActions']);
      expect(sheet?.textContent).toContain(en['navbar.sheetAccount']);

      await act(async () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });

      expect(container.querySelector('#navbar-mobile-sheet')).toBeNull();
      expect(menuBtn?.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(menuBtn);
    });
  });
});
