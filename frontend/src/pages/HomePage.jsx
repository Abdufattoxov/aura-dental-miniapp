import React from 'react';
import {
  Bell,
  Clock,
  MapPin,
  Navigation,
  ArrowRight,
  ChevronRight,
  Sparkles,
  Stethoscope,
  Sun,
  ShieldCheck,
  Plus,
  Gem,
} from 'lucide-react';
import { formatPrice } from '../lib/format';
import { hapticImpact } from '../lib/telegram';

function getServiceIcon(iconName) {
  switch (iconName) {
    case 'stethoscope':
      return Stethoscope;
    case 'sun':
      return Sun;
    case 'shield':
      return ShieldCheck;
    case 'plus':
      return Plus;
    case 'gem':
      return Gem;
    default:
      return Sparkles;
  }
}

export default function HomePage({
  user,
  clinic,
  services,
  onQuickBook,
  onSelectService,
  onOpenServices,
}) {
  const popularServices = services.filter((s) => s.is_popular).slice(0, 4);
  const displayServices = popularServices.length > 0 ? popularServices : services.slice(0, 3);

  return (
    <div className="flex flex-col flex-1">
      {/* Top Greeting Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-secondary">Aura Dental</span>
          <h1 className="font-headline text-headline-md text-light-on-surface text-balance">
            Assalomu alaykum, {user?.first_name || 'Aziz'} 👋
          </h1>
        </div>
        <button
          type="button"
          aria-label="Bildirishnomalar"
          onClick={() => hapticImpact('light')}
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-sm hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change shrink-0"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-mint-highlight" />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-page-margin pb-section flex flex-col gap-section">
        {/* Hero Clinic Card */}
        <article className="bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-clinical border border-light-outline-variant flex flex-col gap-gutter-lg">
          <header className="flex items-start justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-lg bg-mint-tint flex items-center justify-center text-light-primary shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  {clinic?.name || 'Aura Dental'}
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {clinic?.subtitle || 'Premium stomatologiya klinikasi'}
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low shrink-0">
              <span className="font-label text-label-md tabular-nums text-light-on-surface">
                {clinic?.rating || 4.9} <span className="text-star-gold">★</span>{' '}
                <span className="text-light-on-surface-variant font-normal">
                  ({clinic?.review_count || 128} ta)
                </span>
              </span>
            </div>
          </header>

          <div className="h-px bg-light-outline-variant" />

          <div className="grid grid-cols-1 gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
                <Clock className="w-4 h-4 text-light-secondary shrink-0" />
                <span className="font-body text-body-md text-light-on-surface tabular-nums">
                  {clinic?.hours || 'Du–Sha, 09:00–20:00'}
                </span>
              </div>
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container">
                Ochiq
              </span>
            </div>

            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
                <MapPin className="w-4 h-4 text-light-secondary shrink-0" />
                <span className="font-body text-body-md text-light-on-surface">
                  {clinic?.address || 'Toshkent, Chilonzor'}
                </span>
              </div>
              <a
                href={clinic?.map_url || 'https://yandex.uz/maps/?text=Toshkent+Chilonzor+Aura+Dental'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => hapticImpact('light')}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low text-light-primary hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span className="font-label text-label-md">Xarita</span>
              </a>
            </div>
          </div>
        </article>

        {/* Prominent Emerald CTA Card */}
        <button
          type="button"
          onClick={() => {
            hapticImpact('medium');
            onQuickBook();
          }}
          className="w-full text-left bg-light-primary text-light-on-primary rounded-xl p-gutter-xl shadow-md flex items-center justify-between gap-gutter-md hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-lg text-light-on-primary">
              Tezkor qabulga yozilish
            </h2>
            <p className="font-body text-body-md text-light-primary-container">
              30 soniyada bo‘sh vaqtni band qiling
            </p>
          </div>
          <span className="w-11 h-11 rounded-full bg-light-on-primary/15 flex items-center justify-center shrink-0">
            <ArrowRight className="w-5 h-5 text-light-on-primary" />
          </span>
        </button>

        {/* Horizontal Carousel: Ommabop xizmatlar */}
        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface">Ommabop xizmatlar</h2>
            <button
              type="button"
              onClick={() => {
                hapticImpact('light');
                onOpenServices();
              }}
              className="inline-flex items-center gap-gutter-xs text-light-secondary hover:opacity-80"
            >
              <span className="font-label text-label-md">Barchasi</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-gutter-md overflow-x-auto no-scrollbar pb-gutter-xs -mx-page-margin px-page-margin">
            {displayServices.map((svc) => {
              const Icon = getServiceIcon(svc.icon);
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => {
                    hapticImpact('light');
                    onSelectService(svc);
                  }}
                  className="min-w-[216px] text-left shrink-0 bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-clinical border border-light-outline-variant flex flex-col justify-between gap-gutter-lg hover:border-light-primary transition-colors duration-state-change active:scale-[0.98]"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="w-10 h-10 rounded-md bg-mint-tint flex items-center justify-center text-light-secondary">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface line-clamp-2">
                      {svc.name}
                    </h3>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {svc.duration_min} daq •{' '}
                      {svc.category === 'estetika'
                        ? 'Estetika'
                        : svc.category === 'implant'
                        ? 'Implant'
                        : 'Davolash'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant w-full">
                    <span className="font-title text-title-sm text-light-primary tabular-nums">
                      {formatPrice(svc.price)}
                    </span>
                    <ArrowRight className="w-4 h-4 text-light-secondary shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
