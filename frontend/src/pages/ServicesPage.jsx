import React, { useState } from 'react';
import { formatPrice } from '../lib/format';
import { hapticImpact } from '../lib/telegram';

const CATEGORIES = [
  { id: 'all', label: 'Barchasi' },
  { id: 'davolash', label: 'Davolash' },
  { id: 'estetika', label: 'Estetika' },
  { id: 'implant', label: 'Implant' },
];

export default function ServicesPage({ services, onSelectService }) {
  const [category, setCategory] = useState('all');

  const filtered =
    category === 'all' ? services : services.filter((s) => s.category === category);

  return (
    <div className="flex flex-col flex-1">
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-light-on-surface">Xizmatlar</h1>
          <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
            {filtered.length} ta xizmat
          </span>
        </div>

        <div
          role="group"
          aria-label="Xizmat toifalari"
          className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  hapticImpact('light');
                  setCategory(cat.id);
                }}
                className={`shrink-0 inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-full font-label text-label-md transition-colors duration-state-change ${
                  active
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-gutter-md">
        {filtered.length === 0 ? (
          <div className="bg-light-surface-container-lowest rounded-xl p-gutter-xl border border-light-outline-variant text-center text-light-on-surface-variant font-body text-body-md">
            Bu toifada xizmatlar hozircha mavjud emas.
          </div>
        ) : (
          filtered.map((svc) => (
            <article
              key={svc.id}
              className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-clinical border border-light-outline-variant flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <h2 className="font-title text-title-md text-light-on-surface">{svc.name}</h2>
                {svc.description ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-1">
                    {svc.description}
                  </p>
                ) : null}
                <div className="flex items-center gap-gutter-sm text-light-on-surface-variant pt-0.5">
                  <span className="font-body text-body-sm tabular-nums">{svc.duration_min} daq</span>
                  <span aria-hidden="true">•</span>
                  <span className="font-title text-title-sm text-light-primary tabular-nums">
                    {formatPrice(svc.price)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  hapticImpact('medium');
                  onSelectService(svc);
                }}
                className="shrink-0 inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg hover:opacity-90 active:scale-95 transition-transform duration-state-change"
              >
                Tanlash
              </button>
            </article>
          ))
        )}
      </main>
    </div>
  );
}
