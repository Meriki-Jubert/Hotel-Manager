import React, { Suspense, lazy, useEffect, useState } from 'react';
import { HMSProvider, useHMS } from './context/HMSContext';
import { LanguageProvider, useT } from './i18n/LanguageContext';
import { HotelClockProvider } from './context/HotelClockContext';
import { isDemoMode } from './config/appConfig';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { NavigationTabs } from './components/NavigationTabs';
import { RoomMatrix } from './components/RoomMatrix';
import { FrontDeskView } from './components/FrontDeskView';
import { CheckOutModal } from './components/CheckOutModal';
import { GuestFolioModal } from './components/GuestFolioModal';
import { SelectBranchNotice } from './components/SelectBranchNotice';
import { Room, Reservation } from './types/hms';

const CheckInModal = lazy(() =>
  import('./components/CheckInModal').then((m) => ({ default: m.CheckInModal }))
);
const RoomDetailModal = lazy(() =>
  import('./components/RoomDetailModal').then((m) => ({ default: m.RoomDetailModal }))
);
const NightAuditModal = lazy(() =>
  import('./components/NightAuditModal').then((m) => ({ default: m.NightAuditModal }))
);
const NewMaintenanceModal = lazy(() =>
  import('./components/NewMaintenanceModal').then((m) => ({ default: m.NewMaintenanceModal }))
);

const UiGallery = lazy(() =>
  import('./components/UiGallery').then((m) => ({ default: m.UiGallery }))
);

const FoliosListView = lazy(() =>
  import('./components/FoliosListView').then((m) => ({ default: m.FoliosListView }))
);
const RestaurantPOS = lazy(() =>
  import('./components/RestaurantPOS').then((m) => ({ default: m.RestaurantPOS }))
);
const InventoryView = lazy(() =>
  import('./components/InventoryView').then((m) => ({ default: m.InventoryView }))
);
const HousekeepingView = lazy(() =>
  import('./components/HousekeepingView').then((m) => ({ default: m.HousekeepingView }))
);
const MaintenanceView = lazy(() =>
  import('./components/MaintenanceView').then((m) => ({ default: m.MaintenanceView }))
);
const OwnerAnalytics = lazy(() =>
  import('./components/OwnerAnalytics').then((m) => ({ default: m.OwnerAnalytics }))
);
const ReportsView = lazy(() =>
  import('./components/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const GuestsCRM = lazy(() =>
  import('./components/GuestsCRM').then((m) => ({ default: m.GuestsCRM }))
);
const HotelSettingsView = lazy(() =>
  import('./components/HotelSettingsView').then((m) => ({ default: m.HotelSettingsView }))
);

interface LazyErrorBoundaryProps {
  resetKey: string;
  errorMessage: string;
  retryLabel: string;
  children: React.ReactNode;
}

interface LazyErrorBoundaryState {
  hasError: boolean;
  retryNonce: number;
}

class LazyScreenErrorBoundary extends React.Component<
  LazyErrorBoundaryProps,
  LazyErrorBoundaryState
> {
  state: LazyErrorBoundaryState = { hasError: false, retryNonce: 0 };

  static getDerivedStateFromError(): Partial<LazyErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: LazyErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  handleRetry = () => {
    this.setState((prev) => ({ hasError: false, retryNonce: prev.retryNonce + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white text-slate-900 rounded-2xl border border-rose-200 p-6 text-center space-y-3 shadow-xs">
          <p className="text-sm font-medium text-rose-700">{this.props.errorMessage}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }

    return <React.Fragment key={this.state.retryNonce}>{this.props.children}</React.Fragment>;
  }
}

const AuthenticatedDashboard: React.FC = () => {
  const { activeTab, hotelConfig, canRunAudit, reservations, activeBranchId } = useHMS();
  const { t } = useT();

  // Modals state - always executed in stable order
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInInitialRoom, setCheckInInitialRoom] = useState<Room | null>(null);

  const [checkoutReservation, setCheckoutReservation] = useState<Reservation | null>(null);
  const [folioReservation, setFolioReservation] = useState<Reservation | null>(null);
  const [inspectRoom, setInspectRoom] = useState<Room | null>(null);
  const [showNightAuditModal, setShowNightAuditModal] = useState(false);
  const [maintenanceInitialRoom, setMaintenanceInitialRoom] = useState<Room | null>(null);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);

  // Modal Handlers
  const handleOpenCheckInForRoom = (room: Room) => {
    setCheckInInitialRoom(room);
    setShowCheckInModal(true);
  };

  const handleOpenCheckOutForRes = (resId: string) => {
    const res = reservations.find((r) => r.id === resId);
    if (res) {
      setCheckoutReservation(res);
    }
  };

  const handleOpenFolioForRes = (resId: string) => {
    const res = reservations.find((r) => r.id === resId);
    if (res) {
      setFolioReservation(res);
    }
  };

  const handleOpenReportMaintenance = (room?: Room) => {
    setMaintenanceInitialRoom(room || null);
    setShowMaintenanceModal(true);
  };

  const loadingFallback = (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 text-center text-xs font-medium text-slate-300">
      {t('common.loading')}
    </div>
  );

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100"
      style={{
        backgroundImage:
          'radial-gradient(circle at top right, rgba(6, 78, 59, 0.42), transparent 52%), radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.14), transparent 48%), linear-gradient(155deg, #090d16 0%, #0f172a 55%, #022c22 100%)',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Top Navbar */}
      <Navbar
        onOpenCheckIn={() => {
          setCheckInInitialRoom(null);
          setShowCheckInModal(true);
        }}
        onOpenNightAudit={() => setShowNightAuditModal(true)}
      />

      {/* Module Tabs Navigation (Role Isolated) */}
      <NavigationTabs />

      {/* Main View Area */}
      <main className="flex-1 min-w-0 max-w-[2200px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {activeTab === 'matrix' && (
          <RoomMatrix
            onSelectRoom={(room) => setInspectRoom(room)}
            onOpenCheckInForRoom={handleOpenCheckInForRoom}
            onOpenCheckOutForRes={handleOpenCheckOutForRes}
            onOpenFolioForRes={handleOpenFolioForRes}
          />
        )}

        {activeTab === 'reservations' && (
          <FrontDeskView
            onOpenCheckIn={() => {
              setCheckInInitialRoom(null);
              setShowCheckInModal(true);
            }}
            onOpenFolio={handleOpenFolioForRes}
            onOpenCheckOut={handleOpenCheckOutForRes}
          />
        )}

        <LazyScreenErrorBoundary
          resetKey={activeTab}
          errorMessage={t('lazy.loadError')}
          retryLabel={t('common.retry')}
        >
          <Suspense fallback={loadingFallback}>
            {activeTab === 'folios' && (
              <FoliosListView
                onOpenFolio={handleOpenFolioForRes}
                onOpenCheckOut={handleOpenCheckOutForRes}
              />
            )}

            {activeTab === 'pos' && <RestaurantPOS />}

            {activeTab === 'inventory' && <InventoryView />}

            {activeTab === 'housekeeping' && (
              <HousekeepingView onReportMaintenance={handleOpenReportMaintenance} />
            )}

            {activeTab === 'maintenance' && (
              <MaintenanceView onOpenNewTicket={handleOpenReportMaintenance} />
            )}

            {activeTab === 'audit' && (
              activeBranchId === 'all' ? (
                <SelectBranchNotice screenName="Night Audit" />
              ) : (
                <div className="space-y-6">
                  <div className="bg-slate-900 text-white p-5 sm:p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
                    <div className="space-y-1">
                      <h3 className="text-lg sm:text-xl font-bold">End-of-Day Night Audit Hub</h3>
                      <p className="text-xs text-slate-400">
                        Execute batch folio room charges, balance shift cash drawers, and roll over business date.
                      </p>
                    </div>
                    {canRunAudit && (
                      <button
                        onClick={() => setShowNightAuditModal(true)}
                        className="w-full md:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-md transition-all whitespace-nowrap"
                      >
                        Launch Night Audit Wizard
                      </button>
                    )}
                  </div>
                  <OwnerAnalytics />
                </div>
              )
            )}

            {activeTab === 'analytics' && <OwnerAnalytics />}

            {activeTab === 'reports' && <ReportsView />}

            {activeTab === 'guests' && <GuestsCRM />}

            {activeTab === 'settings' && <HotelSettingsView />}
          </Suspense>
        </LazyScreenErrorBoundary>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500 no-print">
        <div className="max-w-[2200px] mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium text-slate-700">{hotelConfig.name}</span>
          {(hotelConfig.city || hotelConfig.address) && (
            <span className="text-xs text-slate-500">
              {hotelConfig.city || hotelConfig.address}
            </span>
          )}
        </div>
      </footer>

      {/* MODALS */}

      {/* Check In Modal */}
      {showCheckInModal && (
        <Suspense fallback={null}>
          <CheckInModal
            initialRoom={checkInInitialRoom}
            onClose={() => {
              setShowCheckInModal(false);
              setCheckInInitialRoom(null);
            }}
            onSuccess={(resId) => {
              setShowCheckInModal(false);
              setCheckInInitialRoom(null);
              handleOpenFolioForRes(resId);
            }}
          />
        </Suspense>
      )}

      {/* Check Out Modal */}
      {checkoutReservation && (
        <CheckOutModal
          reservation={checkoutReservation}
          onClose={() => setCheckoutReservation(null)}
          onSuccess={() => setCheckoutReservation(null)}
          onOpenFolio={() => {
            const current = checkoutReservation;
            setCheckoutReservation(null);
            handleOpenFolioForRes(current.id);
          }}
        />
      )}

      {/* Guest Folio Modal */}
      {folioReservation && (
        <GuestFolioModal
          reservation={folioReservation}
          onClose={() => setFolioReservation(null)}
        />
      )}

      {/* Room Detail / Inspection Modal */}
      {inspectRoom && (
        <Suspense fallback={null}>
          <RoomDetailModal
            room={inspectRoom}
            onClose={() => setInspectRoom(null)}
            onCheckIn={handleOpenCheckInForRoom}
            onCheckOut={(resId) => {
              setInspectRoom(null);
              handleOpenCheckOutForRes(resId);
            }}
            onOpenFolio={(resId) => {
              setInspectRoom(null);
              handleOpenFolioForRes(resId);
            }}
            onReportMaintenance={handleOpenReportMaintenance}
          />
        </Suspense>
      )}

      {/* Night Audit Modal */}
      {showNightAuditModal && (
        <Suspense fallback={null}>
          <NightAuditModal onClose={() => setShowNightAuditModal(false)} />
        </Suspense>
      )}

      {/* New Maintenance Modal */}
      {showMaintenanceModal && (
        <Suspense fallback={null}>
          <NewMaintenanceModal
            initialRoom={maintenanceInitialRoom}
            onClose={() => setShowMaintenanceModal(false)}
            onSuccess={() => setShowMaintenanceModal(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

const canAccessUiGallery = isDemoMode || import.meta.env.DEV;

const AppContent: React.FC = () => {
  const { currentUser } = useHMS();
  const { t } = useT();
  const [hash, setHash] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hash : ''
  );

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (canAccessUiGallery && hash === '#ui-gallery') {
    return (
      <LazyScreenErrorBoundary
        resetKey="ui-gallery"
        errorMessage={t('lazy.loadError')}
        retryLabel={t('common.retry')}
      >
        <Suspense
          fallback={
            <div className="min-h-screen bg-app text-fg flex items-center justify-center p-6 text-sm text-muted">
              {t('common.loading')}
            </div>
          }
        >
          <UiGallery />
        </Suspense>
      </LazyScreenErrorBoundary>
    );
  }

  // If user is not logged in, render the Login Screen as the entry point!
  if (!currentUser) {
    return <LoginPage />;
  }

  // Render dashboard when authenticated
  return <AuthenticatedDashboard />;
};

export function App() {
  return (
    <HMSProvider>
      <LanguageProvider>
        <HotelClockProvider>
          <AppContent />
        </HotelClockProvider>
      </LanguageProvider>
    </HMSProvider>
  );
}

export default App;
