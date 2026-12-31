import React, { useEffect, useState } from 'react';
import { Loader2, X, RefreshCw, Ban } from 'lucide-react';
import { api } from '../lib/api';
import { getNext7Days } from '../lib/format';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import { t, formatCurrency, formatDateLocalized } from '../i18n';

const STATUS_TABS = [
  { id: 'pending', key: 'tab_new' },
  { id: 'confirmed', key: 'tab_confirmed' },
  { id: 'completed', key: 'tab_completed' },
];

export default function AdminAppointmentsPage({
  adminId,
  lang = 'uz',
  onOpenBlockSlots,
  showToast,
}) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, confirmed: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [completeModalAppt, setCompleteModalAppt] = useState(null);
  const [actualAmountInput, setActualAmountInput] = useState('');

  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [newDate, setNewDate] = useState(() => getNext7Days()[0]?.iso || '');
  const [newSlot, setNewSlot] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [availSlots, setAvailSlots] = useState([]);
  const [loadingAvail, setLoadingAvail] = useState(false);

  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [all, st] = await Promise.all([
        api.getAdminAppointments('all', adminId),
        api.getAdminStats(adminId),
      ]);
      setCounts({
        pending: st.pending_count || 0,
        confirmed: st.confirmed_count || 0,
        completed: st.completed_count || 0,
      });
      setItems((all || []).filter((a) => a.status === statusFilter));
    } catch (err) {
      showToast(err.message || t(lang, 'error_generic'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter, adminId]);

  useEffect(() => {
    let cancelled = false;
    async function loadSlots() {
      if (!rescheduleAppt || !newDate) return;
      setLoadingAvail(true);
      try {
        const res = await api.getSlots(rescheduleAppt.doctor_id, newDate);
        if (!cancelled) {
          setAvailSlots(res.slots || []);
          const stillFree = (res.slots || []).find(
            (s) => s.time === newSlot && s.available
          );
          if (!stillFree) setNewSlot('');
        }
      } catch {
        if (!cancelled) setAvailSlots([]);
      } finally {
        if (!cancelled) setLoadingAvail(false);
      }
    }
    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [rescheduleAppt?.id, newDate]);

  const updateStatus = async (apptId, status, actualAmount = null) => {
    setSaving(true);
    try {
      await api.updateAppointmentStatus(
        apptId,
        { status, actual_amount: actualAmount },
        adminId
      );
      hapticNotification('success');
      if (status === 'confirmed') showToast(t(lang, 'toast_confirmed'));
      else if (status === 'completed') showToast(t(lang, 'toast_completed'));
      else if (status === 'cancelled') showToast(t(lang, 'toast_admin_cancel'));
      setCompleteModalAppt(null);
      await loadAll();
    } catch (err) {
      hapticNotification('error');
      showToast(err.message || t(lang, 'error_generic'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openCompleteModal = (appt) => {
    hapticImpact('light');
    setCompleteModalAppt(appt);
    setActualAmountInput(String(appt.expected_amount || 0));
  };

  const openRescheduleModal = (appt) => {
    hapticImpact('light');
    setRescheduleAppt(appt);
    setNewDate(appt.date || getNext7Days()[0]?.iso || '');
    setNewSlot('');
    setRescheduleReason('');
  };

  const handleSaveReschedule = async (e) => {
    e.preventDefault();
    if (!newDate || !newSlot) {
      showToast(t(lang, 'err_pick_slot'), 'error');
      return;
    }
    setSaving(true);
    try {
      await api.rescheduleAppointment(
        rescheduleAppt.id,
        {
          new_date: newDate,
          new_time_slot: newSlot,
          reason: rescheduleReason.trim(),
        },
        adminId
      );
      hapticNotification('success');
      showToast(t(lang, 'toast_rescheduled'));
      setRescheduleAppt(null);
      await loadAll();
    } catch (err) {
      hapticNotification('error');
      showToast(err.message || t(lang, 'error_generic'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      <header className="px-page-margin pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {t(lang, 'appts_mgmt_title')}
          </h1>
          <button
            type="button"
            onClick={() => {
              hapticImpact('light');
              onOpenBlockSlots?.();
            }}
            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-error font-label text-label-sm shadow-sm hover:bg-light-error-container/40 shrink-0"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>{t(lang, 'block_time_btn')}</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Status"
          className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const cnt = counts[tab.id] || 0;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  hapticImpact('light');
                  setStatusFilter(tab.id);
                }}
                className={`shrink-0 inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-full font-label text-label-md tabular-nums transition-colors duration-state-change ${
                  active
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                }`}
              >
                {t(lang, tab.key)} ({cnt})
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-gutter-md">
        {loading ? (
          <div className="py-12 flex items-center justify-center text-light-secondary gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-body text-body-md">{t(lang, 'loading')}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-light-surface-container-lowest rounded-xl p-gutter-xl border border-light-outline-variant text-center text-light-on-surface-variant font-body text-body-md">
            {t(lang, 'empty_appts')}
          </div>
        ) : (
          items.map((appt) => (
            <article
              key={appt.id}
              className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-clinical border border-light-outline-variant flex flex-col gap-gutter-md"
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <div className="flex items-center gap-gutter-sm">
                    <h2 className="font-title text-title-md text-light-on-surface truncate">
                      {appt.patient_name}
                    </h2>
                    <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                      № {appt.ticket_code}
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {appt.phone}
                  </span>
                </div>
                <span className="font-label text-label-md px-gutter-md py-gutter-xs rounded-full bg-mint-tint text-light-primary tabular-nums shrink-0">
                  {formatDateLocalized(appt.date, lang)}, {appt.time_slot}
                </span>
              </div>

              {appt.old_date && appt.old_time_slot ? (
                <div className="px-gutter-md py-gutter-xs rounded-md bg-star-gold/10 border border-star-gold/30 font-body text-body-sm text-light-on-surface">
                  🔄 {t(lang, 'rescheduled_label')}{' '}
                  <span className="line-through opacity-70">
                    {formatDateLocalized(appt.old_date, lang)} {appt.old_time_slot}
                  </span>{' '}
                  → <b>{formatDateLocalized(appt.date, lang)} {appt.time_slot}</b>
                  {appt.reschedule_reason ? ` (${appt.reschedule_reason})` : ''}
                </div>
              ) : null}

              <div className="h-px bg-light-outline-variant" />

              <div className="flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-title text-title-sm text-light-on-surface truncate">
                    {appt.service_name}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {appt.doctor_name}
                  </span>
                </div>
                <span className="font-title text-title-sm text-light-primary tabular-nums shrink-0">
                  {formatCurrency(
                    appt.status === 'completed' && appt.actual_amount != null
                      ? appt.actual_amount
                      : appt.expected_amount,
                    lang
                  )}
                </span>
              </div>

              {appt.status !== 'completed' ? (
                <footer className="flex flex-col gap-gutter-sm pt-gutter-xs">
                  <div className="grid grid-cols-3 gap-gutter-sm">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => openCompleteModal(appt)}
                      className="py-gutter-sm px-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95 active:scale-95 transition-transform"
                    >
                      {t(lang, 'btn_arrived')}
                    </button>
                    {appt.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => updateStatus(appt.id, 'confirmed')}
                        className="py-gutter-sm px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-secondary text-light-secondary font-label text-label-md hover:bg-mint-tint active:scale-95 transition-colors"
                      >
                        {t(lang, 'btn_confirm')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="py-gutter-sm px-gutter-sm rounded-md bg-success-container text-on-success-container font-label text-label-md opacity-80"
                      >
                        {t(lang, 'btn_confirmed')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => updateStatus(appt.id, 'cancelled')}
                      className="py-gutter-sm px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-error text-light-error font-label text-label-md hover:bg-light-error-container active:scale-95 transition-colors"
                    >
                      {t(lang, 'cancel')}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => openRescheduleModal(appt)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-md hover:border-light-primary transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-light-secondary" />
                    <span>{t(lang, 'btn_reschedule')}</span>
                  </button>
                </footer>
              ) : null}
            </article>
          ))
        )}
      </main>

      {completeModalAppt ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-xl border border-light-outline-variant flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  {t(lang, 'modal_pay_title')}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {completeModalAppt.patient_name} • {completeModalAppt.service_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompleteModalAppt(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {t(lang, 'modal_paid_label')}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1000"
                value={actualAmountInput}
                onChange={(e) => setActualAmountInput(e.target.value)}
                className="w-full px-gutter-lg py-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-headline-md tabular-nums text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {t(lang, 'modal_planned_price')}{' '}
                {formatCurrency(completeModalAppt.expected_amount, lang)}
              </span>
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => setCompleteModalAppt(null)}
                className="py-gutter-md rounded-lg border border-light-outline-variant font-label text-label-lg text-light-on-surface"
              >
                {t(lang, 'close')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  updateStatus(
                    completeModalAppt.id,
                    'completed',
                    Math.max(0, parseInt(actualAmountInput || '0', 10))
                  )
                }
                className="py-gutter-md rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60"
              >
                {saving ? t(lang, 'saving') : `✓ ${t(lang, 'btn_confirm')}`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {rescheduleAppt ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleSaveReschedule}
            className="w-full max-w-md bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-xl border border-light-outline-variant flex flex-col gap-gutter-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  {t(lang, 'modal_resch_title')}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {rescheduleAppt.patient_name} •{' '}
                  {formatDateLocalized(rescheduleAppt.date, lang)} {rescheduleAppt.time_slot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleAppt(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-light-surface-container-low text-light-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {t(lang, 'modal_new_date')}
              </span>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-light-outline-variant text-body-md tabular-nums"
              />
            </label>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {t(lang, 'modal_new_slot')}
              </span>
              {loadingAvail ? (
                <div className="py-3 text-body-sm text-light-secondary">{t(lang, 'loading')}</div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {availSlots.map((s) => (
                    <button
                      key={s.time}
                      type="button"
                      disabled={!s.available}
                      onClick={() => setNewSlot(s.time)}
                      className={`py-2 rounded-md font-label text-label-sm tabular-nums ${
                        !s.available
                          ? 'bg-light-surface-container text-light-on-surface-variant opacity-50 line-through cursor-not-allowed'
                          : newSlot === s.time
                          ? 'bg-light-primary text-light-on-primary shadow-sm'
                          : 'border border-light-outline-variant bg-white text-light-on-surface'
                      }`}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {t(lang, 'modal_reason')}
              </span>
              <input
                type="text"
                placeholder={t(lang, 'modal_reason_ph')}
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-light-outline-variant text-body-md"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm pt-1">
              <button
                type="button"
                onClick={() => setRescheduleAppt(null)}
                className="py-gutter-md rounded-lg border border-light-outline-variant font-label text-label-lg text-light-on-surface"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                type="submit"
                disabled={saving || !newSlot}
                className="py-gutter-md rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60"
              >
                {saving ? t(lang, 'saving') : t(lang, 'save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
