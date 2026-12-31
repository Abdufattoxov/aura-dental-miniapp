const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}, telegramUserId = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (telegramUserId) {
    headers['X-Telegram-User-Id'] = String(telegramUserId);
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    let detail = 'Xatolik yuz berdi';
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // keep default
    }
    const err = new Error(detail);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export const api = {
  getClinic: () => request('/api/clinic'),
  getMe: (telegramId) =>
    request(`/api/me?telegram_id=${encodeURIComponent(telegramId || '')}`, {}, telegramId),
  setUserLang: (telegramId, lang) =>
    request(
      '/api/user/lang',
      { method: 'POST', body: JSON.stringify({ telegram_id: telegramId, lang }) },
      telegramId
    ),
  syncUser: (user) =>
    request('/api/users/sync', {
      method: 'POST',
      body: JSON.stringify(user),
    }),
  getServices: (category = 'all', includeInactive = false) =>
    request(`/api/services?category=${encodeURIComponent(category)}&include_inactive=${includeInactive}`),
  getDoctors: (includeInactive = false) =>
    request(`/api/doctors?include_inactive=${includeInactive}`),
  getSlots: (doctorId, date) =>
    request(`/api/slots?doctor_id=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`),
  createAppointment: (payload) =>
    request('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyAppointments: (telegramId) =>
    request(`/api/my-appointments?telegram_id=${encodeURIComponent(telegramId)}`),
  cancelAppointment: (id, userTelegramId) =>
    request(`/api/appointments/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ user_telegram_id: userTelegramId }),
    }),

  // Admin endpoints
  getAdminStats: (adminId) => request('/api/admin/stats', {}, adminId),
  getAdminAppointments: (status, adminId) =>
    request(`/api/admin/appointments?status=${encodeURIComponent(status || 'all')}`, {}, adminId),
  updateAppointmentStatus: (id, payload, adminId) =>
    request(
      `/api/admin/appointments/${id}/status`,
      { method: 'POST', body: JSON.stringify(payload) },
      adminId
    ),
  rescheduleAppointment: (id, payload, adminId) =>
    request(
      `/api/admin/appointments/${id}/reschedule`,
      { method: 'POST', body: JSON.stringify(payload) },
      adminId
    ),
  getBlockedSlots: (doctorId, date, adminId) => {
    const params = new URLSearchParams();
    if (doctorId) params.set('doctor_id', doctorId);
    if (date) params.set('date', date);
    return request(`/api/admin/blocked-slots?${params.toString()}`, {}, adminId);
  },
  createBlockedSlot: (payload, adminId) =>
    request(
      '/api/admin/blocked-slots',
      { method: 'POST', body: JSON.stringify(payload) },
      adminId
    ),
  deleteBlockedSlot: (slotId, adminId) =>
    request(`/api/admin/blocked-slots/${slotId}`, { method: 'DELETE' }, adminId),
  getAdminClients: (q, adminId) =>
    request(`/api/admin/clients?q=${encodeURIComponent(q || '')}`, {}, adminId),
  getExcelExportUrl: (adminId, lang = 'uz') =>
    `${API_BASE}/api/admin/export-excel?admin_id=${encodeURIComponent(adminId || '')}&lang=${encodeURIComponent(lang)}`,
  createService: (payload, adminId) =>
    request('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) }, adminId),
  updateService: (id, payload, adminId) =>
    request(`/api/admin/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, adminId),
  createDoctor: (payload, adminId) =>
    request('/api/admin/doctors', { method: 'POST', body: JSON.stringify(payload) }, adminId),
  updateDoctor: (id, payload, adminId) =>
    request(`/api/admin/doctors/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, adminId),
};
