import React, { useEffect, useState } from 'react';
import { useHMS } from '../context/HMSContext';
import { PosOrder } from '../types/hms';
import { useT } from '../i18n/LanguageContext';
import { translate, Language } from '../i18n/translate';
import type { TranslationKey } from '../i18n/en';
import { tPaymentMethod } from '../i18n/labels';
import { Printer, X, Receipt, CheckCircle2, Ban } from 'lucide-react';

interface PosReceiptModalProps {
  order: PosOrder;
  onClose: () => void;
}

export const PosReceiptModal: React.FC<PosReceiptModalProps> = ({ order, onClose }) => {
  const { hotelConfig, branches, activeBranch, formatMoney } = useHMS();
  const { t, lang } = useT();
  const [receiptLang, setReceiptLang] = useState<Language>(lang);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const branch = branches.find((b) => b.id === order.branchId) || activeBranch || branches[0];
  const hotelName = (branch?.name && branch.name.trim()) || hotelConfig.name;
  const hotelAddress = (branch?.address && branch.address.trim()) || hotelConfig.address;
  const hotelCity = (branch?.city && branch.city.trim()) || hotelConfig.city;
  const hotelPhone = (branch?.phone && branch.phone.trim()) || hotelConfig.phone;

  const tReceipt = (key: TranslationKey | string, vars?: Record<string, string | number>) =>
    translate(receiptLang, key, vars);

  const serviceTargetText = (() => {
    const base = tReceipt(`pos.service.${order.serviceType}` as TranslationKey);
    if (order.mode === 'room' && order.roomNumber) {
      const guestPart = order.guestName ? ` · ${order.guestName}` : '';
      return `${base} · #${order.roomNumber}${guestPart}`;
    }
    if (order.tableNumber) {
      return `${base} · ${order.tableNumber}`;
    }
    return base;
  })();

  const billingLabel =
    order.mode === 'room' && order.roomNumber
      ? tReceipt('pos.receipt.postedToRoom', { room: order.roomNumber })
      : tReceipt('pos.receipt.settledVia', {
          method: tPaymentMethod(tReceipt, order.paymentMethod || 'cash')
        });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('pos.receipt.modalTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-auto print:shadow-none print:border-none print:m-0 print:max-w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar (screen only) */}
        <div className="bg-slate-900 text-white px-5 sm:px-6 py-4 flex items-center justify-between no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">{t('pos.receipt.modalTitle')}</h2>
              <p className="text-xs text-slate-400 font-mono num">{order.orderNumber}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setReceiptLang('en')}
                className={`px-2 py-1 rounded font-bold transition-colors cursor-pointer ${
                  receiptLang === 'en'
                    ? 'bg-champagne-gold-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setReceiptLang('fr')}
                className={`px-2 py-1 rounded font-bold transition-colors cursor-pointer ${
                  receiptLang === 'fr'
                    ? 'bg-champagne-gold-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                FR
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t('common.print')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 sm:p-8 space-y-5 text-slate-900 print:p-0">
          <div className="text-center space-y-1 pb-4 border-b border-slate-200">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">{hotelName}</h1>
            {(hotelAddress || hotelCity) && (
              <p className="text-xs text-slate-600">
                {[hotelAddress, hotelCity].filter(Boolean).join(', ')}
              </p>
            )}
            {hotelPhone && (
              <p className="text-xs text-slate-600">{tReceipt('receipt.tel', { phone: hotelPhone })}</p>
            )}
            <p className="pt-2 text-xs font-bold tracking-wider text-slate-800">
              {tReceipt('pos.receipt.title')}
            </p>
          </div>

          {order.status === 'voided' && (
            <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center justify-between gap-2">
              <span className="font-bold flex items-center gap-1.5">
                <Ban className="w-4 h-4 shrink-0" />
                {tReceipt('pos.receipt.voidedBanner')}
              </span>
              {order.voidReason && <span className="truncate">{order.voidReason}</span>}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                {tReceipt('pos.receipt.orderNumber')}
              </span>
              <span className="font-mono num font-bold text-slate-900">{order.orderNumber}</span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                {tReceipt('receipt.dateTime')}
              </span>
              <span className="font-mono num text-slate-800">{order.createdAt}</span>
            </div>
            <div className="col-span-2">
              <span className="text-[11px] font-semibold text-slate-500 block">
                {tReceipt('pos.receipt.serviceTarget')}
              </span>
              <span className="font-semibold text-slate-900">{serviceTargetText}</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 block">
              {tReceipt('pos.receipt.itemsHeading')}
            </span>
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              {order.lines.map((line, idx) => (
                <div key={`${line.itemId}-${idx}`} className="p-3 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-slate-900">
                      <span className="font-mono num">{line.qty}x</span> {line.itemName}
                    </div>
                    {line.selectedOptions.length > 0 && (
                      <div className="text-[11px] text-slate-600 pl-2">
                        {line.selectedOptions
                          .map((opt) => (opt.qty > 1 ? `${opt.qty}x ${opt.name}` : opt.name))
                          .join(' · ')}
                      </div>
                    )}
                    {line.note && (
                      <div className="text-[11px] text-amber-800 italic pl-2">
                        {line.note}
                      </div>
                    )}
                  </div>
                  <div className="font-mono num font-bold text-slate-900 shrink-0">
                    {formatMoney(line.lineTotal)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-emerald-900 block">
                {tReceipt('pos.receipt.totalLabel')}
              </span>
              <span className="text-[11px] text-emerald-800">{billingLabel}</span>
            </div>
            <span className="text-xl font-bold font-mono num text-emerald-800">
              {formatMoney(order.subtotal)}
            </span>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>{tReceipt('pos.receipt.preparedBy', { name: order.createdBy })}</span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {tReceipt('pos.receipt.thankYou')}
            </span>
          </div>
        </div>

        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end gap-2 no-print">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            {t('common.close')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('receipt.printReceipt')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
