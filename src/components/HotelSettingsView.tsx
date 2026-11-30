import React, { useState } from 'react';
import { useHMS } from '../context/HMSContext';
import { useT } from '../i18n/LanguageContext';
import { ProfileSettings } from './settings/ProfileSettings';
import { BranchSettings } from './settings/BranchSettings';
import { RoomTypeSettings } from './settings/RoomTypeSettings';
import { RoomSettings } from './settings/RoomSettings';
import { StaffSettings } from './settings/StaffSettings';
import { CancellationPolicySettings } from './settings/CancellationPolicySettings';
import { MenuSettings } from './settings/MenuSettings';
import {
  Settings,
  Building,
  GitBranch,
  Layers,
  Bed,
  Users,
  Clock,
  UtensilsCrossed
} from 'lucide-react';

export const HotelSettingsView: React.FC = () => {
  const { t } = useT();
  const {
    branches,
    roomTypes,
    allRooms,
    staffUsers,
    posItems
  } = useHMS();

  const [activeSettingsTab, setActiveSettingsTab] = useState<'profile' | 'branches' | 'room_types' | 'rooms' | 'staff' | 'cancellation' | 'menu'>('profile');

  const settingsTabs: Array<{
    id: 'profile' | 'branches' | 'room_types' | 'rooms' | 'staff' | 'cancellation' | 'menu';
    label: string;
    icon: React.ElementType;
    iconColor: string;
  }> = [
    { id: 'profile', label: t('settings.tabProfile'), icon: Building, iconColor: 'text-emerald-600' },
    { id: 'branches', label: t('settings.tabBranches', { count: branches.length }), icon: GitBranch, iconColor: 'text-teal-600' },
    { id: 'room_types', label: t('settings.tabRoomTypes', { count: roomTypes.length }), icon: Layers, iconColor: 'text-indigo-600' },
    { id: 'rooms', label: t('settings.tabRooms', { count: allRooms.length }), icon: Bed, iconColor: 'text-purple-600' },
    { id: 'staff', label: t('settings.tabStaff', { count: staffUsers.length }), icon: Users, iconColor: 'text-blue-600' },
    { id: 'cancellation', label: t('settings.tabCancellation'), icon: Clock, iconColor: 'text-rose-600' },
    { id: 'menu', label: t('settings.tabMenu', { count: posItems.length }), icon: UtensilsCrossed, iconColor: 'text-amber-600' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner with Subtabs (<1280px shows horizontal tabs inside banner; >=1280px moves tabs to sticky left column) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            {t('settings.shellTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('settings.shellSubtitle')}
          </p>
        </div>

        {/* Horizontal Tab Switcher (< 1280px) */}
        <div className="flex xl:hidden items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold shrink-0 overflow-x-auto">
          {settingsTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSettingsTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSettingsTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${tab.iconColor}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="xl:grid xl:[grid-template-columns:240px_minmax(0,1fr)] xl:gap-6 xl:items-start">
        {/* Vertical Left Navigation Column (>= 1280px) */}
        <nav
          aria-label={t('settings.shellTitle')}
          className="hidden xl:flex flex-col gap-1 bg-white p-2 rounded-xl border border-slate-200 shadow-xs sticky top-36 text-xs font-semibold"
        >
          {settingsTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSettingsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSettingsTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-champagne-gold-400' : tab.iconColor}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Panels */}
        <div className="min-w-0">
          {activeSettingsTab === 'profile' && <ProfileSettings />}
          {activeSettingsTab === 'branches' && <BranchSettings />}
          {activeSettingsTab === 'room_types' && <RoomTypeSettings />}
          {activeSettingsTab === 'rooms' && (
            <RoomSettings onNavigateToRoomTypes={() => setActiveSettingsTab('room_types')} />
          )}
          {activeSettingsTab === 'staff' && <StaffSettings />}
          {activeSettingsTab === 'cancellation' && <CancellationPolicySettings />}
          {activeSettingsTab === 'menu' && <MenuSettings />}
        </div>
      </div>
    </div>
  );
};
