import React from 'react';
import { MapPin } from 'lucide-react';
import { formatUzDate } from '../lib/format';

const STATUS_META = {
  pending: {
    label: 'Yangi • Kutilmoqda',
    className: 'bg-star-gold/15 text-light-on-surface',
  },
  confirmed: {
    label: 'Tasdiqlandi ✓',
    className: 'bg-success-container text-on-success-container',
  },
  completed: {
    label: 'Yakunlandi ✓',
    className: 'bg-success-container text-on-success-container',
  },
  cancelled: {
    label: 'Bekor qilindi',
    className: 'bg-light-error-container text-light-on-error-container',
  },
};

export default function TicketCard({ appointment, mapUrl }) {
  const meta = STATUS_META[appointment.status] || STATUS_META.pending;
  return (
    <article className="relative bg-light-surface-container-lowest rounded-xl shadow-clinical border border-light-outline-variant overflow-hidden">
      {/* Top */}
      <div className="p-gutter-xl flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Elektron chipta
          </span>
          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
            № {appointment.ticket_code}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md shrink-0 ${meta.className}`}
        >
          {meta.label}
        </span>
      </div>

      {/* Dashed boarding-pass divider */}
      <div className="relative flex items-center px-gutter-lg">
        <div className="w-4 h-4 -ml-6 rounded-full bg-light-background border-r border-light-outline-variant shrink-0" />
        <div className="w-full border-t-2 border-dashed border-light-outline-variant" />
        <div className="w-4 h-4 -mr-6 rounded-full bg-light-background border-l border-light-outline-variant shrink-0" />
      </div>

      {/* Bottom */}
      <div className="p-gutter-xl flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span className="font-title text-title-sm text-light-on-surface truncate">
            Aura Dental • Chilonzor
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
            {formatUzDate(appointment.date)}, {appointment.time_slot} • {appointment.doctor_name}
          </span>
        </div>
        <a
          href={mapUrl || 'https://yandex.uz/maps/?text=Toshkent+Chilonzor+Aura+Dental'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-gutter-xs text-light-primary hover:opacity-80 shrink-0"
        >
          <MapPin className="w-4 h-4" />
          <span className="font-label text-label-md">Xarita</span>
        </a>
      </div>
    </article>
  );
}
