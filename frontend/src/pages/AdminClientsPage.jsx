import React, { useEffect, useState } from 'react';
import { Download, Search, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { getInitials } from '../lib/format';
import { hapticImpact } from '../lib/telegram';
import { t, formatCurrency } from '../i18n';

export default function AdminClientsPage({ adminId, lang = 'uz', showToast }) {
  const [query, setQuery] = useState('');
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.getAdminClients(query, adminId);
        if (!cancelled) setClients(data || []);
      } catch (err) {
        if (!cancelled) showToast(err.message || t(lang, 'error_generic'), 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, adminId]);

  const handleExportExcel = () => {
    hapticImpact('medium');
    const url = api.getExcelExportUrl(adminId, lang);
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(t(lang, 'toast_excel'));
  };

  return (
    <div className="flex flex-col flex-1">
      <header className="px-page-margin pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {t(lang, 'clients_title')}
          </h1>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform shrink-0"
          >
            <Download className="w-4 h-4" />
            <span className="font-label text-label-md">Excel (.xlsx)</span>
          </button>
        </div>

        <label className="relative flex items-center">
          <Search className="w-4 h-4 absolute left-gutter-lg text-light-on-surface-variant pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'search_ph')}
            className="w-full pl-11 pr-gutter-lg py-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none shadow-sm transition-colors"
          />
        </label>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-gutter-md">
        {loading ? (
          <div className="py-12 flex items-center justify-center text-light-secondary gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-body text-body-md">{t(lang, 'loading')}</span>
          </div>
        ) : clients.length === 0 ? (
          <div className="bg-light-surface-container-lowest rounded-xl p-gutter-xl border border-light-outline-variant text-center text-light-on-surface-variant font-body text-body-md">
            {t(lang, 'no_clients')}
          </div>
        ) : (
          clients.map((c, idx) => (
            <article
              key={c.id || c.telegram_id}
              className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-clinical border border-light-outline-variant flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 font-title text-title-sm ${
                    idx % 2 === 0
                      ? 'bg-mint-tint text-light-primary'
                      : 'bg-light-primary-container text-light-on-primary-container'
                  }`}
                >
                  {getInitials(c.full_name)}
                </div>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h2 className="font-title text-title-md text-light-on-surface truncate">
                    {c.full_name}
                  </h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums truncate">
                    {c.phone || (c.username ? `@${c.username}` : `ID: ${c.telegram_id}`)}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                <span className="font-title text-title-sm text-light-primary tabular-nums">
                  {formatCurrency(c.total_spent, lang)}
                </span>
                <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant tabular-nums">
                  {t(lang, 'visits_n', { n: c.visits_count })}
                </span>
              </div>
            </article>
          ))
        )}
      </main>
    </div>
  );
}
