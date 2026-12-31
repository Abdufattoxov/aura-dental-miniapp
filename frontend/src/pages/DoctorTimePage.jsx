import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { hapticImpact } from '../lib/telegram';
import {
  t,
  formatCurrency,
  getNext7DaysLocalized,
  localizeServiceName,
  localizeSpecialty,
} from '../i18n';

export default function DoctorTimePage({
  selectedService,
  doctors,
  selectedDoctor,
  onSelectDoctor,
  selectedDate,
  onSelectDate,
  selectedSlot,
  onSelectSlot,
  lang = 'uz',
  onBack,
  onContinue,
}) {
  const days = getNext7DaysLocalized(lang);
  const activeDay = days.find((d) => d.iso === selectedDate) || days[0];

  const [slots, setSlots] = useState([]);
  const [freeCount, setFreeCount] = useState(0);
  const [dayBlocked, setDayBlocked] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (!selectedDate && days[0]) {
      onSelectDate(days[0].iso);
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!selectedDoctor && doctors.length > 0) {
      onSelectDoctor(doctors[0]);
    }
  }, [doctors, selectedDoctor]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!selectedDoctor?.id || !selectedDate) return;
      setLoadingSlots(true);
      try {
        const res = await api.getSlots(selectedDoctor.id, selectedDate);
        if (!cancelled) {
          setSlots(res.slots || []);
          setFreeCount(res.free_count || 0);
          setDayBlocked(Boolean(res.day_blocked));
          setBlockReason(res.block_reason || '');
          const stillFree = (res.slots || []).find(
            (s) => s.time === selectedSlot && s.available
          );
          if (!stillFree) {
            onSelectSlot('');
          }
        }
      } catch {
        if (!cancelled) {
          setSlots([]);
          setFreeCount(0);
          setDayBlocked(false);
          setBlockReason('');
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedDoctor?.id, selectedDate]);

  const canProceed = Boolean(selectedDoctor && selectedDate && selectedSlot);

  return (
    <div className="flex flex-col flex-1 min-h-screen">
      <header className="px-page-margin pt-gutter-lg pb-gutter-md flex items-center gap-gutter-md">
        <button
          type="button"
          aria-label={t(lang, 'back')}
          onClick={() => {
            hapticImpact('light');
            onBack();
          }}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-sm hover:bg-light-surface-container-low shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            {t(lang, 'doctor_time_title')}
          </h1>
          {selectedService ? (
            <p className="font-body text-body-sm text-light-secondary truncate">
              {localizeServiceName(selectedService, lang)} • {formatCurrency(selectedService.price, lang)}
            </p>
          ) : null}
        </div>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-section">
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface">
            {t(lang, 'choose_doctor')}
          </h2>
          <div className="flex flex-col gap-gutter-md">
            {doctors.map((doc) => {
              const isSelected = selectedDoctor?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    hapticImpact('light');
                    onSelectDoctor(doc);
                  }}
                  className={`text-left rounded-lg p-gutter-lg shadow-clinical flex items-center justify-between gap-gutter-md transition-colors duration-state-change ${
                    isSelected
                      ? 'bg-mint-tint border-2 border-light-primary'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary/50'
                  }`}
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <img
                      src={doc.photo_url || '/images/image_1.png'}
                      alt={doc.name}
                      className="w-14 h-14 rounded-full object-cover border border-light-outline-variant shrink-0 bg-light-surface-container-low"
                    />
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <h3 className="font-title text-title-md text-light-on-surface truncate">
                        {doc.name}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {localizeSpecialty(doc.specialty, lang)} •{' '}
                        {t(lang, 'exp_years', { n: doc.experience_years })} • {doc.rating}{' '}
                        <span className="text-star-gold">★</span>
                      </p>
                    </div>
                  </div>
                  {isSelected ? (
                    <CheckCircle2 className="w-6 h-6 text-light-primary shrink-0" />
                  ) : (
                    <Circle className="w-6 h-6 text-light-outline-variant shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              {t(lang, 'choose_day')}
            </h2>
            <span className="font-label text-label-md text-light-secondary">
              {activeDay?.monthName}
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs">
            {days.map((day) => {
              const active = selectedDate === day.iso;
              return (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() => {
                    hapticImpact('light');
                    onSelectDate(day.iso);
                  }}
                  className={`shrink-0 w-14 py-gutter-md rounded-md flex flex-col items-center gap-gutter-xs transition-colors duration-state-change ${
                    active
                      ? 'bg-light-primary text-light-on-primary shadow-sm'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary/60'
                  }`}
                >
                  <span
                    className={`font-label text-label-sm ${
                      active ? 'text-light-primary-container' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {day.dayShort}
                  </span>
                  <span className="font-title text-title-md tabular-nums">{day.dayNum}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">
              {t(lang, 'free_slots')}
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {loadingSlots
                ? t(lang, 'loading')
                : t(lang, 'free_count', { n: freeCount })}
            </span>
          </div>

          {dayBlocked ? (
            <div className="px-gutter-lg py-gutter-md rounded-lg bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant font-body text-body-sm">
              {t(lang, 'day_blocked_prefix')}
              {blockReason ? `: ${blockReason}` : t(lang, 'day_blocked_fallback')}
            </div>
          ) : null}

          {loadingSlots ? (
            <div className="py-8 flex items-center justify-center text-light-secondary gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="font-body text-body-sm">{t(lang, 'updating_schedule')}</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-gutter-md">
              {slots.map((slot) => {
                const isSelected = selectedSlot === slot.time;
                if (!slot.available) {
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled
                      title={
                        slot.reason === 'blocked' || slot.reason === 'blocked_day'
                          ? slot.block_reason || t(lang, 'slot_closed')
                          : slot.reason === 'booked'
                          ? t(lang, 'slot_booked')
                          : t(lang, 'slot_past')
                      }
                      className="py-gutter-md rounded-md bg-light-surface-container text-light-on-surface-variant opacity-60 cursor-not-allowed"
                    >
                      <span className="font-label text-label-lg tabular-nums line-through">
                        {slot.time}
                      </span>
                    </button>
                  );
                }
                return (
                  <button
                    key={slot.time}
                    type="button"
                    onClick={() => {
                      hapticImpact('light');
                      onSelectSlot(slot.time);
                    }}
                    className={`py-gutter-md rounded-md font-label text-label-lg tabular-nums transition-colors duration-state-change ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary shadow-sm'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary'
                    }`}
                  >
                    {slot.time}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="sticky bottom-0 z-30 bg-light-background border-t border-light-outline-variant px-page-margin py-gutter-lg">
        <button
          type="button"
          disabled={!canProceed}
          onClick={() => {
            hapticImpact('medium');
            onContinue();
          }}
          className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded-lg font-label text-label-lg shadow-md transition-all duration-state-change ${
            canProceed
              ? 'bg-light-primary text-light-on-primary hover:opacity-95 active:scale-[0.98]'
              : 'bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed shadow-none'
          }`}
        >
          {t(lang, 'continue_btn')}
        </button>
      </footer>
    </div>
  );
}
