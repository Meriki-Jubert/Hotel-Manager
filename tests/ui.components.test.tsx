// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HMSProvider } from '../src/context/HMSContext';
import { LanguageProvider, useT } from '../src/i18n/LanguageContext';
import { en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';
import { Button } from '../src/components/ui/Button';
import { Modal } from '../src/components/ui/Modal';
import { EmptyState } from '../src/components/ui/EmptyState';
import { StatusBadge } from '../src/components/ui/StatusBadge';
import { BookingStatus, RoomStatus } from '../src/types/hms';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  localStorage.clear();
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
});

describe('UI components', () => {
  describe('Button', () => {
    it('does not fire onClick when disabled or loading', async () => {
      const onClickDisabled = vi.fn();
      const onClickLoading = vi.fn();
      const onClickActive = vi.fn();

      await act(async () => {
        root.render(
          <div>
            <Button disabled onClick={onClickDisabled}>
              Disabled Action
            </Button>
            <Button loading onClick={onClickLoading}>
              Loading Action
            </Button>
            <Button onClick={onClickActive}>Active Action</Button>
          </div>
        );
      });

      const buttons = container.querySelectorAll('button');
      expect(buttons).toHaveLength(3);
      expect(buttons[0].disabled).toBe(true);
      expect(buttons[1].disabled).toBe(true);
      expect(buttons[2].disabled).toBe(false);

      await act(async () => {
        buttons[0].click();
        buttons[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        buttons[1].click();
        buttons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      expect(onClickDisabled).not.toHaveBeenCalled();
      expect(onClickLoading).not.toHaveBeenCalled();

      await act(async () => {
        buttons[2].click();
      });
      expect(onClickActive).toHaveBeenCalledTimes(1);
    });
  });

  describe('Modal', () => {
    it('moves focus inside on open, closes on Escape, and restores focus on close', async () => {
      const TestHarness: React.FC = () => {
        const [open, setOpen] = React.useState(false);
        return (
          <div>
            <button type="button" data-testid="trigger" onClick={() => setOpen(true)}>
              Open Modal
            </button>
            <Modal open={open} onClose={() => setOpen(false)} title="Guest Details">
              <input data-testid="first-input" type="text" defaultValue="Test" />
            </Modal>
          </div>
        );
      };

      await act(async () => {
        root.render(<TestHarness />);
      });

      const trigger = container.querySelector('[data-testid="trigger"]') as HTMLButtonElement;
      expect(trigger).not.toBeNull();

      await act(async () => {
        trigger.focus();
        trigger.click();
      });

      const dialog = container.querySelector('[role="dialog"]') as HTMLElement | null;
      const firstInput = container.querySelector('[data-testid="first-input"]') as HTMLInputElement | null;
      expect(dialog).not.toBeNull();
      expect(dialog?.getAttribute('aria-modal')).toBe('true');
      expect(firstInput).not.toBeNull();
      expect(dialog?.contains(document.activeElement)).toBe(true);
      expect(document.activeElement).toBe(firstInput);

      await act(async () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });

      expect(container.querySelector('[role="dialog"]')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe('EmptyState', () => {
    it('renders its action button and fires its callback on click', async () => {
      const onAction = vi.fn();

      await act(async () => {
        root.render(
          <EmptyState
            title="No rooms found"
            hint="Try clearing the search query."
            action={{
              label: 'Reset filters',
              onClick: onAction,
            }}
          />
        );
      });

      expect(container.textContent).toContain('No rooms found');
      expect(container.textContent).toContain('Try clearing the search query.');
      const actionBtn = container.querySelector('button');
      expect(actionBtn).not.toBeNull();
      expect(actionBtn?.textContent).toContain('Reset filters');

      await act(async () => {
        actionBtn?.click();
      });

      expect(onAction).toHaveBeenCalledTimes(1);
    });
  });

  describe('StatusBadge', () => {
    const roomStatuses: RoomStatus[] = [
      'available',
      'occupied',
      'reserved',
      'dirty',
      'cleaning',
      'maintenance',
    ];
    const bookingStatuses: BookingStatus[] = [
      'reserved',
      'checked_in',
      'checked_out',
      'cancelled',
    ];

    const StatusHarness: React.FC = () => {
      const { lang, setLang } = useT();
      return (
        <div>
          <span data-testid="active-lang">{lang}</span>
          <button type="button" data-testid="switch-fr" onClick={() => setLang('fr')}>
            FR
          </button>
          <button type="button" data-testid="switch-en" onClick={() => setLang('en')}>
            EN
          </button>
          {roomStatuses.map((status) => (
            <div key={`room-${status}`} data-testid={`room-${status}`}>
              <StatusBadge type="room" status={status} />
            </div>
          ))}
          {bookingStatuses.map((status) => (
            <div key={`booking-${status}`} data-testid={`booking-${status}`}>
              <StatusBadge type="booking" status={status} />
            </div>
          ))}
        </div>
      );
    };

    it('renders translated labels (never raw keys) for every room and booking status in English and French', async () => {
      localStorage.setItem('hms_lang', 'en');

      await act(async () => {
        root.render(
          <HMSProvider>
            <LanguageProvider>
              <StatusHarness />
            </LanguageProvider>
          </HMSProvider>
        );
      });

      expect(container.querySelector('[data-testid="active-lang"]')?.textContent).toBe('en');

      for (const status of roomStatuses) {
        const text = container.querySelector(`[data-testid="room-${status}"]`)?.textContent?.trim() || '';
        const expectedKey = `status.room.${status}` as keyof typeof en;
        expect(text).toBe(en[expectedKey]);
        expect(text.startsWith('status.')).toBe(false);
      }

      for (const status of bookingStatuses) {
        const text = container.querySelector(`[data-testid="booking-${status}"]`)?.textContent?.trim() || '';
        const expectedKey = `status.booking.${status}` as keyof typeof en;
        expect(text).toBe(en[expectedKey]);
        expect(text.startsWith('status.')).toBe(false);
      }

      const switchFr = container.querySelector('[data-testid="switch-fr"]') as HTMLButtonElement;
      await act(async () => {
        switchFr.click();
      });

      expect(container.querySelector('[data-testid="active-lang"]')?.textContent).toBe('fr');

      for (const status of roomStatuses) {
        const text = container.querySelector(`[data-testid="room-${status}"]`)?.textContent?.trim() || '';
        const expectedKey = `status.room.${status}` as keyof typeof fr;
        expect(text).toBe(fr[expectedKey]);
        expect(text.startsWith('status.')).toBe(false);
      }

      for (const status of bookingStatuses) {
        const text = container.querySelector(`[data-testid="booking-${status}"]`)?.textContent?.trim() || '';
        const expectedKey = `status.booking.${status}` as keyof typeof fr;
        expect(text).toBe(fr[expectedKey]);
        expect(text.startsWith('status.')).toBe(false);
      }
    });
  });
});
