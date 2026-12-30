import React from 'react';
import { Home, Stethoscope, CalendarDays } from 'lucide-react';
import { hapticImpact } from '../lib/telegram';

const TABS = [
  { id: 'home', label: 'Asosiy', icon: Home },
  { id: 'services', label: 'Xizmatlar', icon: Stethoscope },
  { id: 'my-appointments', label: 'Qabullarim', icon: CalendarDays },
];

export default function ClientBottomNav({ activeTab, onNavigate }) {
  return (
    <nav
      aria-label="Asosiy navigatsiya"
      className="sticky bottom-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant rounded-t-xl px-gutter-lg py-gutter-sm shadow-sm"
    >
      <div role="tablist" className="grid grid-cols-3 gap-gutter-xs">
        {TABS.map(({ id, label, icon: Icon }) => {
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
              <span className="font-label text-label-sm">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
