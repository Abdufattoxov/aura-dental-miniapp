import React from 'react';
import { MapPin } from 'lucide-react';
import { t, formatDateLocalized } from '../i18n';

const STATUS_STYLE = {
  pending: 'bg-star-gold/15 text-light-on-surface',
  confirmed: 'bg-success-container text-on-success-container',
  completed: 'bg-success-container text-on-success-container',
  cancelled: 'bg-light-error-container text-light-on-error-container',
};

export default function TicketCard({ appointment, mapUrl, lang = 'uz' }) {
  const statusKey = `st_${appointment.status || 'pending'}`;
  const className = STATUS_STYLE[appointment.status] || STATUS_STYLE.pending;
  return (
    <article className="relative bg-light-surface-container-lowest rounded-xl shadow-clinical border border-light-outline-variant overflow-hidden">
      <div className="p-gutter-xl flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {t(lang, 'digital_ticket')}
          </span>
          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
            № {appointment.ticket_code}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md shrink-0 ${className}`}
        >
          {t(lang, statusKey)}
        </span>
      </div>

      <div className="relative flex items-center px-gutter-lg">
        <div className="w-4 h-4 -ml-6 rounded-full bg-light-background border-r border-light-outline-variant shrink-0" />
        <div className="w-full border-t-2 border-dashed border-light-outline-variant" />
        <div className="w-4 h-4 -mr-6 rounded-full bg-light-background border-l border-light-outline-variant shrink-0" />
      </div>

      <div className="p-gutter-xl flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span className="font-title text-title-sm text-light-on-surface truncate">
            Aura Dental • {t(lang, 'clinic_address').split(',')[1]?.trim() || 'Chilonzor'}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
            {formatDateLocalized(appointment.date, lang)}, {appointment.time_slot} • {appointment.doctor_name}
          </span>
        </div>
        <a
          href={mapUrl || 'https://yandex.uz/maps/?text=Toshkent+Chilonzor+Aura+Dental'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-gutter-xs text-light-primary hover:opacity-80 shrink-0"
        >
          <MapPin className="w-4 h-4" />
          <span className="font-label text-label-md">{t(lang, 'map')}</span>
        </a>
      </div>
    </article>
  );
}
