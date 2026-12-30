import React, { useState } from 'react';
import { ArrowLeft, Phone, Loader2, CheckCircle2 } from 'lucide-react';
import TicketCard from '../components/TicketCard';
import { api } from '../lib/api';
import { formatPrice, formatUzDate, formatPhoneMask } from '../lib/format';
import { hapticImpact, hapticNotification } from '../lib/telegram';

export default function ConfirmTicketPage({
  user,
  clinic,
  service,
  doctor,
  date,
  timeSlot,
  onBack,
  onBooked,
  onGoMyAppointments,
  showToast,
}) {
  const [patientName, setPatientName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState('+998 ');
  const [submitting, setSubmitting] = useState(false);
  const [createdAppt, setCreatedAppt] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientName.trim() || patientName.trim().length < 2) {
      showToast('Iltimos, ismingizni kiriting', 'error');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 12) {
      showToast('Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX)', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const appt = await api.createAppointment({
        user_telegram_id: user?.telegram_id || null,
        patient_name: patientName.trim(),
        phone: phone.trim(),
        service_id: service.id,
        doctor_id: doctor.id,
        date,
        time_slot: timeSlot,
      });
      setCreatedAppt(appt);
      hapticNotification('success');
      showToast(`Qabulingiz tasdiqlandi! Chipta № ${appt.ticket_code}`);
      if (onBooked) onBooked(appt);
    } catch (err) {
      hapticNotification('error');
      showToast(err.message || 'Xatolik yuz berdi', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdAppt) {
    return (
      <div className="flex flex-col flex-1 min-h-screen">
        <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center gap-gutter-md">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Qabul rasmiylashtirildi
          </h1>
        </header>

        <main className="flex-1 px-page-margin pb-section flex flex-col gap-section">
          <div className="bg-mint-tint border border-mint-highlight/30 rounded-xl p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-14 h-14 rounded-full bg-success-container text-light-primary flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Rahmat, {createdAppt.patient_name}!
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Qabul vaqtidan 2 soat oldin Telegram orqali eslatma yuboramiz.
            </p>
          </div>

          <TicketCard appointment={createdAppt} mapUrl={clinic?.map_url} />

          <article className="bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-clinical border border-light-outline-variant flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface-variant">Xizmat</span>
              <span className="font-title text-title-sm text-light-on-surface text-right">
                {createdAppt.service_name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface-variant">Telefon</span>
              <span className="font-title text-title-sm text-light-on-surface tabular-nums">
                {createdAppt.phone}
              </span>
            </div>
            <div className="h-px bg-light-outline-variant" />
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-title text-title-md text-light-on-surface">Summa</span>
              <span className="font-title text-title-lg text-light-primary tabular-nums">
                {formatPrice(createdAppt.expected_amount)}
              </span>
            </div>
          </article>
        </main>

        <footer className="sticky bottom-0 z-30 bg-light-background border-t border-light-outline-variant px-page-margin py-gutter-lg">
          <button
            type="button"
            onClick={() => {
              hapticImpact('light');
              onGoMyAppointments();
            }}
            className="w-full inline-flex items-center justify-center px-gutter-xl py-gutter-lg rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg shadow-md hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
          >
            Qabullarimni ko‘rish
          </button>
        </footer>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-screen">
      {/* Contextual Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center gap-gutter-md">
        <button
          type="button"
          aria-label="Orqaga"
          onClick={() => {
            hapticImpact('light');
            onBack();
          }}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-sm hover:bg-light-surface-container-low shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Qabulni tasdiqlash
        </h1>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-section">
        {/* Booking Summary Card */}
        <article className="bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-clinical border border-light-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              Buyurtma tafsilotlari
            </h2>
            <span className="font-label text-label-sm text-light-secondary">Aura Dental</span>
          </header>

          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface-variant">Xizmat</span>
              <span className="font-title text-title-sm text-light-on-surface text-right">
                {service?.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface-variant">Shifokor</span>
              <span className="font-title text-title-sm text-light-on-surface text-right">
                {doctor?.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Sana va vaqt
              </span>
              <span className="font-title text-title-sm text-light-on-surface tabular-nums text-right">
                {formatUzDate(date)}, {timeSlot}
              </span>
            </div>
          </div>

          <div className="h-px bg-light-outline-variant" />

          <div className="flex items-center justify-between gap-gutter-md">
            <span className="font-title text-title-md text-light-on-surface">Jami</span>
            <span className="font-title text-title-lg text-light-primary tabular-nums">
              {formatPrice(service?.price)}
            </span>
          </div>
        </article>

        {/* Patient Input Fields */}
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface">Bemor ma’lumotlari</h2>

          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Ismingiz
              </span>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Ismingizni kiriting"
                className="w-full px-gutter-lg py-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-lg text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Telefon raqamingiz
              </span>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 absolute left-gutter-lg text-light-on-surface-variant pointer-events-none" />
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
                  placeholder="+998 90 123 45 67"
                  className="w-full pl-11 pr-gutter-lg py-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-lg tabular-nums text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-state-change"
                />
              </div>
            </label>
          </div>
        </section>

        {/* Ticket Preview */}
        <section className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Elektron chipta ko‘rinishi
          </span>
          <TicketCard
            appointment={{
              ticket_code: 'AD-•••',
              status: 'pending',
              date,
              time_slot: timeSlot,
              doctor_name: doctor?.name || '',
            }}
            mapUrl={clinic?.map_url}
          />
        </section>
      </main>

      {/* Sticky Bottom CTA */}
      <footer className="sticky bottom-0 z-30 bg-light-background border-t border-light-outline-variant px-page-margin py-gutter-lg">
        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg shadow-md hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Saqlanmoqda...</span>
            </>
          ) : (
            <span>Qabulni tasdiqlash</span>
          )}
        </button>
      </footer>
    </form>
  );
}
