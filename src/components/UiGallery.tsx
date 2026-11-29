import React, { useState } from 'react';
import { ArrowLeft, CalendarCheck2, Plus, BedDouble } from 'lucide-react';
import { useT } from '../i18n/LanguageContext';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { StatusBadge } from './ui/StatusBadge';
import { EmptyState } from './ui/EmptyState';
import { PageHeader } from './ui/PageHeader';
import { Modal } from './ui/Modal';
import { Field, Input, Select, Textarea, getControlClasses } from './ui/Field';
import { MoneyInput } from './ui/MoneyInput';
import { BookingStatus, RoomStatus } from '../types/hms';

const ROOM_STATUSES: RoomStatus[] = [
  'available',
  'occupied',
  'reserved',
  'dirty',
  'cleaning',
  'maintenance',
];

const BOOKING_STATUSES: BookingStatus[] = [
  'reserved',
  'checked_in',
  'checked_out',
  'cancelled',
];

const GalleryShowcaseContent: React.FC<{ surfaceLabel: string }> = ({ surfaceLabel }) => {
  const { t } = useT();
  const [guestName, setGuestName] = useState('');
  const [roomCat, setRoomCat] = useState('invalid');
  const [deposit, setDeposit] = useState(25000);
  const [notes, setNotes] = useState('');
  const [emptyActionCount, setEmptyActionCount] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* PageHeader */}
      <PageHeader
        title={`${t('gallery.samplePageTitle')} (${surfaceLabel})`}
        subtitle={t('gallery.samplePageSubtitle')}
        actions={
          <>
            <Button variant="secondary" size="sm">
              {t('common.print')}
            </Button>
            <Button variant="primary" size="md" leftIcon={<Plus className="w-4 h-4" />}>
              {t('frontDesk.newReservation')}
            </Button>
          </>
        }
      />

      {/* Buttons in all variants & states */}
      <Card title={t('gallery.buttonsHeading')}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">{t('gallery.buttonsPrimary')}</Button>
            <Button variant="secondary">{t('gallery.buttonsSecondary')}</Button>
            <Button variant="ghost">{t('gallery.buttonsGhost')}</Button>
            <Button variant="danger">{t('gallery.buttonsDanger')}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="sm">
              {t('gallery.buttonsSmall')}
            </Button>
            <Button variant="secondary" size="sm">
              {t('gallery.buttonsSmall')}
            </Button>
            <Button variant="primary" disabled>
              {t('gallery.buttonsDisabled')}
            </Button>
            <Button variant="secondary" loading>
              {t('gallery.buttonsLoading')}
            </Button>
            <Button variant="danger" loading>
              {t('gallery.buttonsLoading')}
            </Button>
          </div>
        </div>
      </Card>

      {/* Badges & StatusBadges */}
      <Card title={t('gallery.badgesHeading')}>
        <div className="space-y-5">
          <div>
            <p className="label mb-2">{t('gallery.badgesTones')}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{t('gallery.badgeNeutral')}</Badge>
              <Badge tone="success">{t('gallery.badgeSuccess')}</Badge>
              <Badge tone="warning">{t('gallery.badgeWarning')}</Badge>
              <Badge tone="danger">{t('gallery.badgeDanger')}</Badge>
              <Badge tone="info">{t('gallery.badgeInfo')}</Badge>
            </div>
          </div>

          <div>
            <p className="label mb-2">{t('gallery.roomStatuses')}</p>
            <div className="flex flex-wrap items-center gap-2">
              {ROOM_STATUSES.map((status) => (
                <StatusBadge key={status} type="room" status={status} />
              ))}
            </div>
          </div>

          <div>
            <p className="label mb-2">{t('gallery.bookingStatuses')}</p>
            <div className="flex flex-wrap items-center gap-2">
              {BOOKING_STATUSES.map((status) => (
                <StatusBadge key={status} type="booking" status={status} />
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          title={t('gallery.cardTitle')}
          subtitle={t('gallery.cardSubtitle')}
          actions={
            <Button variant="secondary" size="sm">
              {t('common.edit')}
            </Button>
          }
        >
          <p className="text-sm text-fg">{t('gallery.cardBody')}</p>
        </Card>

        <Card
          header={
            <div className="flex items-center justify-between w-full gap-2">
              <span className="text-sm font-semibold text-fg flex items-center gap-2">
                <BedDouble className="w-4 h-4 text-primary-600" />
                {t('gallery.customHeaderCardTitle')}
              </span>
              <StatusBadge type="room" status="available" />
            </div>
          }
        >
          <p className="caption">{t('gallery.cardBody')}</p>
        </Card>
      </div>

      {/* Form controls */}
      <Card title={t('gallery.formsHeading')}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label={t('gallery.fieldGuestName')}
            hint={t('gallery.fieldGuestNameHint')}
            required
          >
            <Input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={t('gallery.fieldGuestNamePlaceholder')}
            />
          </Field>

          <Field
            label={t('gallery.fieldRoomCategory')}
            error={roomCat === 'invalid' ? t('gallery.fieldErrorMsg') : undefined}
          >
            <Select value={roomCat} onChange={(e) => setRoomCat(e.target.value)}>
              <option value="invalid">{t('gallery.fieldOptionInvalid')}</option>
              <option value="standard">{t('gallery.fieldOptionStandard')}</option>
              <option value="deluxe">{t('gallery.fieldOptionDeluxe')}</option>
            </Select>
          </Field>

          <Field label={t('gallery.fieldDeposit')}>
            <MoneyInput
              value={deposit}
              onChange={setDeposit}
              className={getControlClasses('md', false, 'num')}
            />
          </Field>

          <Field label={t('gallery.fieldDisabled')}>
            <Input value="RES-2026-0412" disabled className="num" />
          </Field>

          <Field label={t('gallery.fieldNotes')} className="md:col-span-2">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('gallery.fieldNotesPlaceholder')}
            />
          </Field>
        </div>
      </Card>

      {/* EmptyState & Modal trigger */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <EmptyState
          icon={<CalendarCheck2 className="w-5 h-5" />}
          title={t('gallery.emptyTitle')}
          hint={
            emptyActionCount > 0
              ? t('gallery.emptyClickedCount', { count: emptyActionCount })
              : t('gallery.emptyHint')
          }
          action={{
            label: t('gallery.emptyAction'),
            onClick: () => setEmptyActionCount((c) => c + 1),
          }}
        />

        <Card title={t('gallery.emptyAndModalHeading')}>
          <div className="space-y-3">
            <p className="caption">{t('gallery.modalBodyHint')}</p>
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              {t('gallery.openModalBtn')}
            </Button>
          </div>
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('gallery.modalTitle')}
        subtitle={t('gallery.modalSubtitle')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="caption">{t('gallery.modalBodyHint')}</p>
          <Field label={t('gallery.fieldGuestName')} required>
            <Input
              defaultValue="Amadou Bello"
              placeholder={t('gallery.fieldGuestNamePlaceholder')}
            />
          </Field>
          <Field label={t('gallery.fieldNotes')}>
            <Textarea placeholder={t('gallery.fieldNotesPlaceholder')} />
          </Field>
        </div>
      </Modal>
    </div>
  );
};

export const UiGallery: React.FC = () => {
  const { t, lang, setLang } = useT();

  const handleBackToApp = () => {
    window.location.hash = '';
  };

  return (
    <div className="min-h-screen bg-app text-fg py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top bar */}
        <PageHeader
          title={t('gallery.title')}
          subtitle={t('gallery.subtitle')}
          actions={
            <>
              <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    lang === 'en' ? 'bg-primary-600 text-white' : 'text-muted hover:text-fg'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('fr')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    lang === 'fr' ? 'bg-primary-600 text-white' : 'text-muted hover:text-fg'
                  }`}
                >
                  FR
                </button>
              </div>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                onClick={handleBackToApp}
              >
                {t('gallery.backToApp')}
              </Button>
            </>
          }
        />

        {/* Tokens & Typography Overview */}
        <Card title={t('gallery.tokensHeading')} subtitle={t('gallery.tokensSubtitle')}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-2">
              <p className="label">{t('gallery.neutralPalette')}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-line bg-app p-2 text-fg">bg-app</div>
                <div className="rounded-lg border border-line bg-surface p-2 text-fg">bg-surface</div>
                <div className="rounded-lg border border-line bg-surface-muted p-2 text-muted">surface-muted</div>
                <div className="rounded-lg border border-line bg-champagne-gold-500 p-2 text-slate-950 font-semibold">gold-500</div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="label">{t('gallery.primaryPalette')}</p>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <div className="rounded-md bg-primary-100 text-primary-900 p-2 font-semibold">100</div>
                <div className="rounded-md bg-primary-600 text-white p-2 font-semibold">600</div>
                <div className="rounded-md bg-primary-800 text-white p-2 font-semibold">800</div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="label">{t('gallery.semanticPalette')}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-md border border-success-line bg-success-bg text-success-fg p-2 font-semibold">success</div>
                <div className="rounded-md border border-warning-line bg-warning-bg text-warning-fg p-2 font-semibold">warning</div>
                <div className="rounded-md border border-danger-line bg-danger-bg text-danger-fg p-2 font-semibold">danger</div>
                <div className="rounded-md border border-info-line bg-info-bg text-info-fg p-2 font-semibold">info</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="label">{t('gallery.typeScaleTitle')}</p>
              <p className="text-fg">{t('gallery.typeBodySample')}</p>
              <p className="label">{t('gallery.typeLabelSample')}</p>
              <p className="caption">{t('gallery.typeCaptionSample')}</p>
              <p className="table-head">{t('gallery.typeTableHeadSample')}</p>
              <p className="num text-sm font-semibold text-fg">{t('gallery.typeNumSample')}</p>
            </div>
          </div>
        </Card>

        {/* Showcase 1: Light Background (bg-app) */}
        <section className="rounded-xl border border-line bg-app text-fg p-5 sm:p-7 space-y-5">
          <div className="border-b border-line pb-3">
            <h2 className="text-lg font-bold text-fg">{t('gallery.lightSurfaceTitle')}</h2>
            <p className="caption mt-0.5">{t('gallery.lightSurfaceDesc')}</p>
          </div>
          <GalleryShowcaseContent surfaceLabel="Light" />
        </section>

        {/* Showcase 2: Current Dark Background */}
        <section
          className="rounded-xl border border-slate-800 text-slate-100 p-5 sm:p-7 space-y-5"
          style={{
            backgroundImage:
              'radial-gradient(circle at top right, rgba(6, 78, 59, 0.42), transparent 52%), radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.14), transparent 48%), linear-gradient(155deg, #090d16 0%, #0f172a 55%, #022c22 100%)',
          }}
        >
          <div className="border-b border-slate-700/70 pb-3">
            <h2 className="text-lg font-bold text-white">{t('gallery.darkSurfaceTitle')}</h2>
            <p className="text-xs text-slate-300 mt-0.5">{t('gallery.darkSurfaceDesc')}</p>
          </div>
          <GalleryShowcaseContent surfaceLabel="Dark" />
        </section>
      </div>
    </div>
  );
};
