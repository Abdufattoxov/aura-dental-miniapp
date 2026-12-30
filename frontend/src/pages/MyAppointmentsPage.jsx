import React, { useEffect, useState } from 'react';
import { CalendarX2, Loader2 } from 'lucide-react';
import TicketCard from '../components/TicketCard';
import { api } from '../lib/api';
import { formatPrice, canCancelAppointment } from '../lib/format';
import { hapticImpact, hapticNotification } from '../lib/telegram';

export default function MyAppointmentsPage({
  user,
  clinic,
  onQuickBook,
  showToast,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const loadAppointments = async () => {
    if (!user?.telegram_id) return;
    setLoading(true);
    try {
      const data = await api.getMyAppointments(user.telegram_id);
      setItems(data || []);
    } catch {
      showToast('Qabullarni yuklab bo‘lmadi', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [user?.telegram_id]);

  const handleCancel = async (appt) => {
    hapticImpact('medium');
    setCancellingId(appt.id);
    try {
      await api.cancelAppointment(appt.id, user.telegram_id);
      hapticNotification('success');
      showToast(`№ ${appt.ticket_code} qabul bekor qilindi`);
      await loadAppointments();
    } catch (err) {
      hapticNotification('error');
      showToast(err.message || 'Bekor qilib bo‘lmadi', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Qabullarim</h1>
        <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
          {items.length} ta
        </span>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-gutter-lg">
        {loading ? (
          <div className="py-12 flex items-center justify-center text-light-secondary gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-body text-body-md">Yuklanmoqda...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-clinical border border-light-outline-variant flex flex-col items-center text-center gap-gutter-md mt-4">
            <div className="w-12 h-12 rounded-full bg-mint-tint text-light-secondary flex items-center justify-center">
              <CalendarX2 className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-light-on-surface">
                Hozircha qabullaringiz yo‘q
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Shifokor va qulay vaqtni 30 soniyada tanlang.
              </p>
            </div>
            <button
              type="button"
              onClick={onQuickBook}
              className="px-gutter-xl py-gutter-md rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 active:scale-95 transition-transform"
            >
              Qabulga yozilish
            </button>
          </div>
        ) : (
          items.map((appt) => {
            const isActive = appt.status === 'pending' || appt.status === 'confirmed';
            const allowedToCancel = isActive && canCancelAppointment(appt.date, appt.time_slot);
            return (
              <div key={appt.id} className="flex flex-col gap-gutter-sm">
                <TicketCard appointment={appt} mapUrl={clinic?.map_url} />
                <div className="bg-light-surface-container-lowest rounded-lg px-gutter-lg py-gutter-md border border-light-outline-variant flex items-center justify-between gap-gutter-md">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-title text-title-sm text-light-on-surface truncate">
                      {appt.service_name}
                    </span>
                    <span className="font-label text-label-sm text-light-primary tabular-nums">
                      {formatPrice(
                        appt.status === 'completed' && appt.actual_amount != null
                          ? appt.actual_amount
                          : appt.expected_amount
                      )}
                    </span>
                  </div>
                  {isActive ? (
                    <button
                      type="button"
                      disabled={!allowedToCancel || cancellingId === appt.id}
                      onClick={() => handleCancel(appt)}
                      title={
                        allowedToCancel
                          ? 'Qabulni bekor qilish'
                          : 'Kamida 2 soat oldin bekor qilish mumkin'
                      }
                      className={`shrink-0 px-gutter-md py-gutter-xs rounded-md font-label text-label-md border transition-colors ${
                        allowedToCancel
                          ? 'border-light-error text-light-error hover:bg-light-error-container'
                          : 'border-light-outline-variant text-light-on-surface-variant opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {cancellingId === appt.id ? 'Kutish...' : 'Bekor qilish'}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
