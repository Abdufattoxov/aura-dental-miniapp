import React from 'react';
import { BarChart3, CalendarCheck2, Users, Settings } from 'lucide-react';
import { hapticImpact } from '../lib/telegram';
import { t } from '../i18n';

const TABS = [
  { id: 'admin-stats', key: 'nav_stats', icon: BarChart3 },
  { id: 'admin-appointments', key: 'nav_appts', icon: CalendarCheck2 },
  { id: 'admin-clients', key: 'nav_clients', icon: Users },
  { id: 'admin-settings', key: 'nav_settings', icon: Settings },
];

export default function AdminBottomNav({ activeTab, onNavigate, lang = 'uz' }) {
  return (
    <nav
      aria-label="Admin navigation"
      className="sticky bottom-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant rounded-t-xl px-gutter-md py-gutter-sm shadow-sm"
    >
      <div role="tablist" className="grid grid-cols-4 gap-gutter-xs">
        {TABS.map(({ id, key, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                hapticImpact('light');
                onNavigate(id);
              }}
              className={`flex flex-col items-center justify-center gap-gutter-xs py-gutter-xs rounded-md transition-colors duration-state-change ${
                active
                  ? 'text-light-primary font-semibold'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="font-label text-label-sm">{t(lang, key)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
