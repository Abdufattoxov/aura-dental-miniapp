import React, { useEffect, useState } from 'react';
import { Calendar, Users, CalendarCheck, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatPrice, formatShortMillions } from '../lib/format';

export default function AdminStatsPage({ adminId, showToast }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminStats(adminId);
      setStats(data);
    } catch (err) {
      showToast(err.message || 'Statistikani yuklab bo‘lmadi', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [adminId]);

  const weekly = stats?.weekly_revenue || [];
  const maxRev = Math.max(...weekly.map((d) => d.revenue || 0), 100000);

  return (
    <div className="flex flex-col flex-1">
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-secondary">Aura Dental</span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Admin Panel</h1>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant shadow-sm text-light-on-surface hover:border-light-primary transition-colors shrink-0"
        >
          <Calendar className="w-4 h-4 text-light-secondary" />
          <span className="font-label text-label-md">Bugun / Shu hafta</span>
        </button>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-section">
        {loading ? (
          <div className="py-12 flex items-center justify-center text-light-secondary gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-body text-body-md">Yuklanmoqda...</span>
          </div>
        ) : (
          <>
            {/* 2x2 KPI Metric Cards Grid */}
            <section
              aria-label="Asosiy ko‘rsatkichlar"
              className="grid grid-cols-2 gap-gutter-md items-stretch"
            >
              {/* KPI 1: Haqiqiy tushum */}
              <article className="h-full bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-clinical border border-light-outline-variant flex flex-col justify-between gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Haqiqiy tushum
                  </span>
                  <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container tabular-nums shrink-0">
                    Keldi
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-lg text-light-on-surface tabular-nums leading-tight">
                    {formatPrice(stats?.actual_revenue || 0)}
                  </span>
                  <span className="font-label text-label-sm text-light-secondary">
                    {stats?.completed_count || 0} ta yakunlangan
                  </span>
                </div>
              </article>

              {/* KPI 2: Kutilayotgan */}
              <article className="h-full bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-clinical border border-light-outline-variant flex flex-col justify-between gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Kutilayotgan
                  </span>
                  <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-star-gold/15 text-light-on-surface shrink-0">
                    Faol
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-lg text-light-on-surface tabular-nums leading-tight">
                    {formatPrice(stats?.expected_revenue || 0)}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {stats?.active_count || 0} ta faol yozuv
                  </span>
                </div>
              </article>

              {/* KPI 3: Obunachilar */}
              <article className="h-full bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-clinical border border-light-outline-variant flex flex-col justify-between gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Obunachilar
                  </span>
                  <Users className="w-4 h-4 text-light-secondary" />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {stats?.total_subscribers || 0} ta
                  </span>
                  <span className="font-label text-label-sm text-light-secondary tabular-nums">
                    +{stats?.today_subscribers || 0} bugun
                  </span>
                </div>
              </article>

              {/* KPI 4: Bugungi qabullar */}
              <article className="h-full bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-clinical border border-light-outline-variant flex flex-col justify-between gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Bugungi qabullar
                  </span>
                  <CalendarCheck className="w-4 h-4 text-light-primary" />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {stats?.today_appointments || 0} ta
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {stats?.today_completed || 0} keldi • {stats?.today_active || 0} kutilmoqda
                  </span>
                </div>
              </article>
            </section>

            {/* Weekly Revenue Bar Chart Card */}
            <article className="bg-light-surface-container-lowest rounded-xl p-gutter-xl shadow-clinical border border-light-outline-variant flex flex-col gap-gutter-lg">
              <header className="flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Haftalik tushum
                  </h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    So‘nggi 7 kunlik haqiqiy dinamika
                  </span>
                </div>
                <span className="font-label text-label-md px-gutter-md py-gutter-xs rounded-full bg-mint-tint text-light-primary tabular-nums shrink-0">
                  {formatShortMillions(stats?.weekly_total || 0)}
                </span>
              </header>

              <div className="grid grid-cols-7 gap-gutter-sm items-end h-40 pt-gutter-md">
                {weekly.map((day, idx) => {
                  const pct = day.revenue > 0 ? Math.max(18, Math.round((day.revenue / maxRev) * 100)) : 10;
                  const isToday = idx === weekly.length - 1;
                  const barColor =
                    day.revenue === 0
                      ? 'bg-light-surface-container'
                      : isToday
                      ? 'bg-light-primary'
                      : idx >= 4
                      ? 'bg-mint-highlight'
                      : 'bg-light-primary-container';
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-gutter-sm h-full justify-end"
                      title={`${day.date}: ${formatPrice(day.revenue)}`}
                    >
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-sm transition-all duration-300 ${barColor}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`font-label text-label-sm ${
                          isToday ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </article>
          </>
        )}
      </main>
    </div>
  );
}
