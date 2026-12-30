import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, User } from 'lucide-react';
import { api } from './lib/api';
import { initTelegramApp, getTelegramUser, setupBackButton } from './lib/telegram';
import { getNext7Days } from './lib/format';
import ClientBottomNav from './components/ClientBottomNav';
import AdminBottomNav from './components/AdminBottomNav';
import Toast from './components/Toast';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import DoctorTimePage from './pages/DoctorTimePage';
import ConfirmTicketPage from './pages/ConfirmTicketPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import AdminStatsPage from './pages/AdminStatsPage';
import AdminAppointmentsPage from './pages/AdminAppointmentsPage';
import AdminClientsPage from './pages/AdminClientsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';

export default function App() {
  const [tgUser] = useState(() => getTelegramUser());
  const [isAdmin, setIsAdmin] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [canAccessAdmin, setCanAccessAdmin] = useState(false);
  const [mode, setMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'admin' ? 'admin' : 'client';
  });

  const [screen, setScreen] = useState('home');
  const [clinic, setClinic] = useState(null);
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);

  // Booking flow state
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => getNext7Days()[0]?.iso || '');
  const [selectedSlot, setSelectedSlot] = useState('');

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const [clinicData, svcData, docData] = await Promise.all([
        api.getClinic(),
        api.getServices('all'),
        api.getDoctors(),
      ]);
      setClinic(clinicData);
      setServices(svcData || []);
      setDoctors(docData || []);
      if (docData?.length && !selectedDoctor) {
        setSelectedDoctor(docData[0]);
      }
    } catch {
      // Backend might be starting
    }
  }, [selectedDoctor]);

  useEffect(() => {
    initTelegramApp();
    loadCatalog();
    api
      .syncUser({
        telegram_id: tgUser.telegram_id,
        full_name: tgUser.full_name,
        username: tgUser.username,
      })
      .then((res) => {
        const adm = Boolean(res?.is_admin);
        const demo = Boolean(res?.demo_mode);
        const can = Boolean(res?.can_access_admin || adm || demo);
        setIsAdmin(adm);
        setDemoMode(demo);
        setCanAccessAdmin(can);
        if (!can) {
          setMode('client');
          setScreen('home');
        }
      })
      .catch(() => {});
    api
      .getMe(tgUser.telegram_id)
      .then((me) => {
        const adm = Boolean(me?.is_admin);
        const demo = Boolean(me?.demo_mode);
        const can = Boolean(me?.can_access_admin || adm || demo);
        setIsAdmin(adm);
        setDemoMode(demo);
        setCanAccessAdmin(can);
        if (!can) {
          setMode('client');
          setScreen('home');
        }
      })
      .catch(() => {});
  }, []);

  // Telegram BackButton integration for sub-screens
  useEffect(() => {
    const isSub = mode === 'client' && (screen === 'doctor-time' || screen === 'confirm');
    return setupBackButton(isSub, () => {
      if (screen === 'confirm') setScreen('doctor-time');
      else if (screen === 'doctor-time') setScreen('services');
    });
  }, [mode, screen]);

  const handleSelectService = (svc) => {
    setSelectedService(svc);
    if (!selectedDoctor && doctors.length > 0) setSelectedDoctor(doctors[0]);
    setScreen('doctor-time');
  };

  const handleQuickBook = () => {
    if (services.length > 0) {
      setSelectedService(selectedService || services[0]);
    }
    if (!selectedDoctor && doctors.length > 0) {
      setSelectedDoctor(doctors[0]);
    }
    setScreen('doctor-time');
  };

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'admin') {
      setScreen('admin-stats');
    } else {
      setScreen('home');
    }
  };

  const showClientNav =
    mode === 'client' &&
    (screen === 'home' || screen === 'services' || screen === 'my-appointments');
  const showAdminNav = mode === 'admin' && canAccessAdmin;
  const showAdminSwitcher = canAccessAdmin;

  return (
    <div className="min-h-screen bg-light-background flex flex-col items-center">
      <div className="w-full max-w-md min-h-screen flex flex-col bg-light-background relative shadow-sm">
        <Toast toast={toast} />

        {/* Role Switcher (only shown if is_admin or DEMO_MODE=true) */}
        {showAdminSwitcher ? (
          <div className="px-page-margin pt-2 flex justify-end">
            <div className="inline-flex items-center p-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant">
              <button
                type="button"
                onClick={() => handleSwitchMode('client')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm transition-colors ${
                  mode === 'client'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Mijoz
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('admin')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm transition-colors ${
                  mode === 'admin'
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-on-surface-variant'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
            </div>
          </div>
        ) : null}

        {/* Demo Mode Banner in Admin Panel */}
        {mode === 'admin' && demoMode ? (
          <div className="mx-page-margin mt-2 px-gutter-md py-gutter-sm rounded-lg bg-star-gold/15 border border-star-gold/40 text-light-on-surface font-body text-body-sm">
            👁 Demo rejim: Real klinikada bu bo‘lim faqat rahbar Telegram ID’siga ko‘rinadi.
          </div>
        ) : null}

        {/* Client Mode Screens */}
        {mode === 'client' && screen === 'home' && (
          <HomePage
            user={tgUser}
            clinic={clinic}
            services={services}
            onQuickBook={handleQuickBook}
            onSelectService={handleSelectService}
            onOpenServices={() => setScreen('services')}
          />
        )}

        {mode === 'client' && screen === 'services' && (
          <ServicesPage services={services} onSelectService={handleSelectService} />
        )}

        {mode === 'client' && screen === 'doctor-time' && (
          <DoctorTimePage
            selectedService={selectedService}
            doctors={doctors}
            selectedDoctor={selectedDoctor}
            onSelectDoctor={setSelectedDoctor}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            selectedSlot={selectedSlot}
            onSelectSlot={setSelectedSlot}
            onBack={() => setScreen('services')}
            onContinue={() => setScreen('confirm')}
          />
        )}

        {mode === 'client' && screen === 'confirm' && (
          <ConfirmTicketPage
            user={tgUser}
            clinic={clinic}
            service={selectedService}
            doctor={selectedDoctor}
            date={selectedDate}
            timeSlot={selectedSlot}
            onBack={() => setScreen('doctor-time')}
            onBooked={() => setSelectedSlot('')}
            onGoMyAppointments={() => setScreen('my-appointments')}
            showToast={showToast}
          />
        )}

        {mode === 'client' && screen === 'my-appointments' && (
          <MyAppointmentsPage
            user={tgUser}
            clinic={clinic}
            onQuickBook={handleQuickBook}
            showToast={showToast}
          />
        )}

        {/* Admin Mode Screens */}
        {mode === 'admin' && (screen === 'admin-stats' || !screen.startsWith('admin-')) && (
          <AdminStatsPage adminId={tgUser.telegram_id} showToast={showToast} />
        )}

        {mode === 'admin' && screen === 'admin-appointments' && (
          <AdminAppointmentsPage
            adminId={tgUser.telegram_id}
            onOpenBlockSlots={() => setScreen('admin-settings')}
            showToast={showToast}
          />
        )}

        {mode === 'admin' && screen === 'admin-clients' && (
          <AdminClientsPage adminId={tgUser.telegram_id} showToast={showToast} />
        )}

        {mode === 'admin' && screen === 'admin-settings' && (
          <AdminSettingsPage
            adminId={tgUser.telegram_id}
            onCatalogChanged={loadCatalog}
            showToast={showToast}
          />
        )}

        {/* Persistent Bottom Navigation */}
        {showClientNav ? (
          <ClientBottomNav activeTab={screen} onNavigate={setScreen} />
        ) : null}
        {showAdminNav ? (
          <AdminBottomNav
            activeTab={screen.startsWith('admin-') ? screen : 'admin-stats'}
            onNavigate={setScreen}
          />
        ) : null}
      </div>
    </div>
  );
}
