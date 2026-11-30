import React, { useState } from 'react';
import { useHMS } from '../context/HMSContext';
import { useT } from '../i18n/LanguageContext';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Percent,
  Bed,
  CreditCard,
  Calendar,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Building,
  MapPin
} from 'lucide-react';
import { PaymentMethod } from '../types/hms';
import { sumPaymentsByMethod } from '../utils/folio';
import { tPaymentMethod } from '../i18n/labels';

export const OwnerAnalytics: React.FC = () => {
  const { t } = useT();
  const {
    rooms,
    reservations,
    transactions,
    nightAuditReports,
    formatMoney,
    businessDate,
    roomTypes,
    branches,
    activeBranchId,
    activeBranch,
    hasMultipleActiveBranches,
    allRooms,
    allReservations,
    allTransactions,
    branchBusinessDates
  } = useHMS();

  const [activeSubTab, setActiveSubTab] = useState<'metrics' | 'audits'>('metrics');

  // Calculate live KPIs
  const activeRoomTypeIds = new Set(roomTypes.filter((rt) => rt.isActive !== false).map((rt) => rt.id));
  const activeRooms = rooms.filter((r) => r.isActive !== false && activeRoomTypeIds.has(r.roomTypeId));
  const totalRooms = activeRooms.length;
  const occupiedRooms = activeRooms.filter((r) => r.status === 'occupied').length;
  const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

  const roomRevenueToday = reservations
    .filter((r) => r.bookingStatus === 'checked_in')
    .reduce((s, r) => s + r.nightlyRate, 0);

  const posRevenueToday = transactions
    .filter((t) => t.category === 'restaurant' || t.category === 'beverage' || t.category === 'laundry')
    .reduce((s, t) => s + t.amount, 0);

  const totalRevenue = roomRevenueToday + posRevenueToday;
  const adr = occupiedRooms > 0 ? roomRevenueToday / occupiedRooms : 0;
  const revPar = totalRooms > 0 ? roomRevenueToday / totalRooms : 0;

  // Breakdown by payment method using sumPaymentsByMethod
  const paymentMethods: PaymentMethod[] = ['cash', 'momo', 'orange_money', 'card', 'bank_transfer'];
  const paymentsByMethod = paymentMethods.reduce((acc, m) => {
    acc[m] = sumPaymentsByMethod(transactions, m);
    return acc;
  }, {} as Record<string, number>);

  const totalCollected = Object.values(paymentsByMethod).reduce((s, a) => s + a, 0);

  // Revenue by room type
  const revenueByType = roomTypes.map((rt) => {
    const matchingRooms = rooms.filter((r) => r.roomTypeId === rt.id && r.status === 'occupied');
    const rev = matchingRooms.reduce((s, r) => s + r.pricePerNight, 0);
    return {
      name: rt.name,
      occupied: matchingRooms.length,
      revenue: rev
    };
  });

  // Per-Branch performance comparison
  const activeBranchList = branches.filter((b) => b.isActive);
  const branchComparison = activeBranchList.map((b) => {
    const bRooms = allRooms.filter(
      (r) => r.branchId === b.id && r.isActive !== false && activeRoomTypeIds.has(r.roomTypeId)
    );
    const bTotalRooms = bRooms.length;
    const bOccupied = bRooms.filter((r) => r.status === 'occupied').length;
    const bOccRate = bTotalRooms > 0 ? (bOccupied / bTotalRooms) * 100 : 0;
    const bRoomRev = allReservations
      .filter((r) => r.branchId === b.id && r.bookingStatus === 'checked_in')
      .reduce((s, r) => s + r.nightlyRate, 0);
    const bPosRev = allTransactions
      .filter(
        (t) =>
          t.branchId === b.id &&
          !t.voided &&
          (t.category === 'restaurant' || t.category === 'beverage' || t.category === 'laundry')
      )
      .reduce((s, t) => s + t.amount, 0);
    const bTotalRev = bRoomRev + bPosRev;
    const bAdr = bOccupied > 0 ? bRoomRev / bOccupied : 0;
    const bRevPar = bTotalRooms > 0 ? bRoomRev / bTotalRooms : 0;
    const bDate = branchBusinessDates[b.id] || businessDate;

    return {
      branch: b,
      totalRooms: bTotalRooms,
      occupied: bOccupied,
      occupancyRate: bOccRate,
      roomRevenue: bRoomRev,
      posRevenue: bPosRev,
      totalRevenue: bTotalRev,
      adr: bAdr,
      revPar: bRevPar,
      businessDate: bDate
    };
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            {t('analytics.title')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('analytics.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-100 p-1 rounded-lg flex text-xs font-semibold">
            <button
              onClick={() => setActiveSubTab('metrics')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeSubTab === 'metrics'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('analytics.realTimeKpis')}
            </button>
            <button
              onClick={() => setActiveSubTab('audits')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeSubTab === 'audits'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('analytics.auditArchive', { count: nightAuditReports.length })}
            </button>
          </div>
        </div>
      </div>

      {activeSubTab === 'metrics' ? (
        <div className="space-y-6">
          {/* Main KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[11px]">{t('analytics.todayEstRevenue')}</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold font-mono num text-slate-900 mt-2">
                {formatMoney(totalRevenue)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                <span>{t('analytics.roomsRev', { amount: formatMoney(roomRevenueToday) })}</span>
                <span>{t('analytics.fnbRev', { amount: formatMoney(posRevenueToday) })}</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[11px]">{t('analytics.occupancyRate')}</span>
                <Percent className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold font-mono num text-emerald-700 mt-2">
                {occupancyRate.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {t('analytics.roomsOccupiedSub', { occupied: occupiedRooms, total: totalRooms })}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[11px]">{t('analytics.adr')}</span>
                <TrendingUp className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold font-mono num text-slate-900 mt-2">
                {formatMoney(adr)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {t('analytics.adrSub')}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[11px]">{t('analytics.revPar')}</span>
                <Bed className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold font-mono num text-slate-900 mt-2">
                {formatMoney(revPar)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {t('analytics.revParSub', { total: totalRooms })}
              </div>
            </div>
          </div>

          {/* Per-Branch Comparison Table (Shown when multi-branch property is active) */}
          {hasMultipleActiveBranches && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Building className="w-4 h-4 text-teal-600" />
                    {t('analytics.multiBranchLedger')}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('analytics.multiBranchSub')}
                  </p>
                </div>
                {activeBranchId === 'all' && (
                  <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-200 shrink-0">
                    {t('analytics.enterpriseView')}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 uppercase text-[10px] font-bold text-slate-600 border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-4">{t('analytics.colBranch')}</th>
                      <th className="py-2.5 px-3 text-center">{t('analytics.colDate')}</th>
                      <th className="py-2.5 px-3 text-center">{t('analytics.colRooms')}</th>
                      <th className="py-2.5 px-3 text-center">{t('analytics.colOcc')}</th>
                      <th className="py-2.5 px-3 text-right">{t('analytics.colRoomRev')}</th>
                      <th className="py-2.5 px-3 text-right">{t('analytics.colPosRev')}</th>
                      <th className="py-2.5 px-3 text-right">{t('analytics.colTotalRev')}</th>
                      <th className="py-2.5 px-3 text-right">{t('analytics.colAdr')}</th>
                      <th className="py-2.5 px-3 text-right">{t('analytics.colRevPar')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {branchComparison.map((item) => (
                      <tr
                        key={item.branch.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          activeBranchId === item.branch.id ? 'bg-teal-50/40 font-medium' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                {item.branch.name}
                                {activeBranchId === item.branch.id && (
                                  <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-1.5 py-0.2 rounded">
                                    {t('analytics.activeBadge')}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                {item.branch.city || t('analytics.unassignedLocation')}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-slate-600">
                          {item.businessDate}
                        </td>
                        <td className="py-3 px-3 text-center font-mono">
                          <span className="font-bold text-slate-900">{item.occupied}</span>
                          <span className="text-slate-400"> / {item.totalRooms}</span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex flex-col items-center gap-1 w-24">
                            <span className="font-bold font-mono num text-emerald-700">
                              {item.occupancyRate.toFixed(1)}%
                            </span>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${Math.min(100, item.occupancyRate)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono num font-medium text-slate-800">
                          {formatMoney(item.roomRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-slate-600">
                          {formatMoney(item.posRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num font-bold text-slate-900">
                          {formatMoney(item.totalRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num font-semibold text-indigo-700">
                          {formatMoney(item.adr)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-slate-700">
                          {formatMoney(item.revPar)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {branchComparison.length > 1 && (
                    <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
                      <tr>
                        <td className="py-3 px-4">
                          <span>{t('analytics.consolidatedTotal', { count: branchComparison.length })}</span>
                        </td>
                        <td className="py-3 px-3 text-center text-slate-400 font-mono">-</td>
                        <td className="py-3 px-3 text-center font-mono num">
                          {branchComparison.reduce((s, i) => s + i.occupied, 0)} / {branchComparison.reduce((s, i) => s + i.totalRooms, 0)}
                        </td>
                        <td className="py-3 px-3 text-center font-mono num text-emerald-700">
                          {(() => {
                            const totRooms = branchComparison.reduce((s, i) => s + i.totalRooms, 0);
                            const totOcc = branchComparison.reduce((s, i) => s + i.occupied, 0);
                            return totRooms > 0 ? ((totOcc / totRooms) * 100).toFixed(1) : '0.0';
                          })()}%
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-slate-800">
                          {formatMoney(branchComparison.reduce((s, i) => s + i.roomRevenue, 0))}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-slate-600">
                          {formatMoney(branchComparison.reduce((s, i) => s + i.posRevenue, 0))}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-emerald-800">
                          {formatMoney(branchComparison.reduce((s, i) => s + i.totalRevenue, 0))}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-indigo-800">
                          {(() => {
                            const totOcc = branchComparison.reduce((s, i) => s + i.occupied, 0);
                            const totRoomRev = branchComparison.reduce((s, i) => s + i.roomRevenue, 0);
                            return formatMoney(totOcc > 0 ? totRoomRev / totOcc : 0);
                          })()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono num text-slate-800">
                          {(() => {
                            const totRooms = branchComparison.reduce((s, i) => s + i.totalRooms, 0);
                            const totRoomRev = branchComparison.reduce((s, i) => s + i.roomRevenue, 0);
                            return formatMoney(totRooms > 0 ? totRoomRev / totRooms : 0);
                          })()}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* Revenue Breakdown & Payment Channels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Payment Method Channels */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  {t('analytics.cashFlowGateway')}
                </h3>
                <span className="text-xs font-mono font-bold text-emerald-700">
                  {formatMoney(totalCollected)}
                </span>
              </div>

              <div className="space-y-3">
                {[
                  { id: 'momo', label: t('analytics.momoLabel'), color: 'bg-yellow-400', amount: paymentsByMethod['momo'] || 0 },
                  { id: 'orange_money', label: t('analytics.orangeLabel'), color: 'bg-orange-500', amount: paymentsByMethod['orange_money'] || 0 },
                  { id: 'cash', label: t('analytics.cashLabel'), color: 'bg-emerald-500', amount: paymentsByMethod['cash'] || 0 },
                  { id: 'card', label: t('analytics.cardLabel'), color: 'bg-blue-500', amount: paymentsByMethod['card'] || 0 },
                  { id: 'bank_transfer', label: t('analytics.bankLabel'), color: 'bg-indigo-500', amount: paymentsByMethod['bank_transfer'] || 0 }
                ].map((item) => {
                  const pct = totalCollected > 0 ? (item.amount / totalCollected) * 100 : 0;
                  return (
                    <div key={item.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-700">{item.label}</span>
                        <span className="font-mono text-slate-900 font-bold">
                          {formatMoney(item.amount)} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Room Category Performance */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Bed className="w-4 h-4 text-indigo-600" />
                  {t('analytics.roomCategoryContribution')}
                </h3>
              </div>

              <div className="space-y-3">
                {revenueByType.map((item, idx) => {
                  const pct = roomRevenueToday > 0 ? (item.revenue / roomRevenueToday) * 100 : 0;
                  return (
                    <div key={idx} className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-800">{item.name}</span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatMoney(item.revenue)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{t('analytics.activeRoomsSub', { count: item.occupied })}</span>
                        <span>{t('analytics.nightlyYieldSub', { pct: pct.toFixed(1) })}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      ) : (
        /* Night Audit Archive View */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900">
              {t('analytics.auditArchiveTitle')}
            </h3>
            <span className="text-xs text-slate-500 font-mono">
              {t('analytics.auditsLogged', { count: nightAuditReports.length })}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4">{t('analytics.colAuditDate')}</th>
                  <th className="py-3 px-4">{t('analytics.colOcc')}</th>
                  <th className="py-3 px-4">{t('analytics.colGrossRev')}</th>
                  <th className="py-3 px-4">{t('analytics.colAdr')}</th>
                  <th className="py-3 px-4">{t('analytics.colRevPar')}</th>
                  <th className="py-3 px-4">{t('analytics.colFloat')}</th>
                  <th className="py-3 px-4">{t('analytics.colDiscrepancy')}</th>
                  <th className="py-3 px-4">{t('analytics.colAuditedBy')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {nightAuditReports.map((audit) => (
                  <tr key={audit.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {audit.date}
                    </td>
                    <td className="py-3 px-4 font-mono num text-emerald-700 font-bold">
                      {audit.occupancyRate}% ({audit.roomsOccupied}/{audit.totalRooms})
                    </td>
                    <td className="py-3 px-4 font-mono num font-bold text-slate-900">
                      {formatMoney(audit.totalGrossRevenue)}
                    </td>
                    <td className="py-3 px-4 font-mono num text-slate-700">
                      {formatMoney(audit.adr)}
                    </td>
                    <td className="py-3 px-4 font-mono num text-slate-700">
                      {formatMoney(audit.revPar)}
                    </td>
                    <td className="py-3 px-4 font-mono num text-slate-600 text-[11px]">
                      {t('analytics.cashMomoFormat', { cash: formatMoney(audit.cashCollected), momo: formatMoney(audit.momoCollected) })}
                    </td>
                    <td className="py-3 px-4 font-mono num font-bold">
                      <span
                        className={
                          audit.discrepancy === 0
                            ? 'text-emerald-600'
                            : audit.discrepancy > 0
                            ? 'text-blue-600'
                            : 'text-rose-600'
                        }
                      >
                        {audit.discrepancy === 0 ? t('analytics.balanced') : formatMoney(audit.discrepancy)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {audit.auditedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

