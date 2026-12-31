const STORAGE_KEY = 'aura_dental_lang';

export function normalizeLang(code) {
  if (!code) return 'uz';
  const c = String(code).trim().toLowerCase();
  if (c.startsWith('ru')) return 'ru';
  if (c.startsWith('en')) return 'en';
  return 'uz';
}

export function detectInitialLang(tgLangCode) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'uz' || saved === 'ru' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return normalizeLang(tgLangCode);
}

export function saveLangLocal(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, normalizeLang(lang));
  } catch {
    // ignore
  }
}

export const SERVICE_NAME_FALLBACKS = {
  'Birlamchi ko‘rik va konsultatsiya': {
    ru: 'Первичный осмотр и консультация',
    en: 'Initial Checkup & Consultation',
  },
  'AirFlow tish tozalash': {
    ru: 'Чистка зубов AirFlow',
    en: 'AirFlow Teeth Cleaning',
  },
  'Kariesni og‘riqsiz davolash': {
    ru: 'Безболезненное лечение кариеса',
    en: 'Painless Cavity Treatment',
  },
  'Lazerli tish oqartirish': {
    ru: 'Лазерное отбеливание зубов',
    en: 'Laser Teeth Whitening',
  },
  'Implant o‘rnatish (Osstem)': {
    ru: 'Установка импланта (Osstem)',
    en: 'Dental Implant (Osstem)',
  },
  'Sirkoniy toj (Koronka)': {
    ru: 'Циркониевая коронка',
    en: 'Zirconia Crown',
  },
};

export function localizeServiceName(svc, lang = 'uz') {
  if (!svc) return '';
  if (lang === 'uz') return svc.name;
  if (lang === 'ru' && svc.name_ru) return svc.name_ru;
  if (lang === 'en' && svc.name_en) return svc.name_en;
  return SERVICE_NAME_FALLBACKS[svc.name]?.[lang] || svc.name;
}

export function localizeSpecialty(spec, lang = 'uz') {
  if (!spec || lang === 'uz') return spec || '';
  const map = {
    Terapevt: { ru: 'Терапевт', en: 'Therapist' },
    Ortodont: { ru: 'Ортодонт', en: 'Orthodontist' },
    Xirurg: { ru: 'Хирург', en: 'Surgeon' },
    Implantolog: { ru: 'Имплантолог', en: 'Implantologist' },
  };
  return map[spec]?.[lang] || spec;
}

const WEEKDAYS = {
  uz: ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const MONTHS_SHORT = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const MONTHS_TITLE = {
  uz: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

export function getNext7DaysLocalized(lang = 'uz') {
  const code = normalizeLang(lang);
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const tashkent = new Date(utc + 5 * 3600000);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(tashkent);
    d.setDate(tashkent.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push({
      iso: `${yyyy}-${mm}-${dd}`,
      dayShort: WEEKDAYS[code][d.getDay()],
      dayNum: d.getDate(),
      monthName: MONTHS_TITLE[code][d.getMonth()],
      label: `${d.getDate()} ${MONTHS_SHORT[code][d.getMonth()]}`,
    });
  }
  return days;
}

export function formatDateLocalized(isoDate, lang = 'uz') {
  if (!isoDate) return '';
  const code = normalizeLang(lang);
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (code === 'uz') return `${day}-${MONTHS_SHORT.uz[monthIdx] || ''}`;
  if (code === 'en') return `${MONTHS_SHORT.en[monthIdx] || ''} ${day}`;
  return `${day} ${MONTHS_SHORT.ru[monthIdx] || ''}`;
}

export function formatCurrency(amount, lang = 'uz') {
  const code = normalizeLang(lang);
  const num = Number(amount || 0);
  const formatted = Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const unit = code === 'ru' ? 'сум' : code === 'en' ? 'UZS' : 'so‘m';
  return `${formatted} ${unit}`;
}

export function formatShortMillionsLocalized(amount, lang = 'uz') {
  const code = normalizeLang(lang);
  const num = Number(amount || 0);
  if (num >= 1_000_000) {
    const val = (num / 1_000_000).toFixed(1).replace(/\.0$/, '');
    const mln = code === 'en' ? 'M UZS' : code === 'ru' ? 'млн сум' : 'mln so‘m';
    return `${val} ${mln}`;
  }
  return formatCurrency(num, code);
}

const STRINGS = {
  uz: {
    // Common & Role
    role_client: 'Mijoz',
    role_admin: 'Admin',
    demo_banner: '👁 Demo rejim: Real klinikada bu bo‘lim faqat rahbar Telegram ID’siga ko‘rinadi.',
    loading: 'Yuklanmoqda...',
    back: 'Orqaga',
    close: 'Yopish',
    save: 'Saqlash',
    cancel: 'Bekor',
    error_generic: 'Xatolik yuz berdi',
    min: 'daq',
    reviews: 'ta',
    // Nav Client
    nav_home: 'Asosiy',
    nav_services: 'Xizmatlar',
    nav_my_appts: 'Qabullarim',
    // Nav Admin
    nav_stats: 'Statistika',
    nav_appts: 'Qabullar',
    nav_clients: 'Mijozlar',
    nav_settings: 'Sozlamalar',
    // Home
    greeting: 'Assalomu alaykum',
    clinic_subtitle: 'Premium stomatologiya klinikasi',
    clinic_hours: 'Du–Sha, 09:00–20:00',
    clinic_address: 'Toshkent, Chilonzor',
    open_now: 'Ochiq',
    map: 'Xarita',
    quick_book_title: 'Tezkor qabulga yozilish',
    quick_book_sub: '30 soniyada bo‘sh vaqtni band qiling',
    popular_services: 'Ommabop xizmatlar',
    view_all: 'Barchasi',
    // Services
    services_title: 'Xizmatlar',
    services_count: '{n} ta xizmat',
    cat_all: 'Barchasi',
    cat_davolash: 'Davolash',
    cat_estetika: 'Estetika',
    cat_implant: 'Implant',
    select_btn: 'Tanlash',
    no_services: 'Bu toifada xizmatlar hozircha mavjud emas.',
    // Doctor & Time
    doctor_time_title: 'Shifokor va vaqt',
    choose_doctor: 'Shifokorni tanlang',
    exp_years: '{n} yil tajriba',
    choose_day: 'Kunni tanlang',
    free_slots: 'Bo‘sh vaqtlar',
    free_count: '{n} ta bo‘sh',
    updating_schedule: 'Jadval yangilanmoqda...',
    day_blocked_prefix: '🚫 Bu kun yopilgan',
    day_blocked_fallback: '. Iltimos, boshqa kunni tanlang.',
    continue_btn: 'Davom etish →',
    slot_booked: 'Band',
    slot_closed: 'Yopilgan',
    slot_past: 'O‘tgan vaqt',
    // Confirm & Ticket
    confirm_title: 'Qabulni tasdiqlash',
    booking_details: 'Buyurtma tafsilotlari',
    service_label: 'Xizmat',
    doctor_label: 'Shifokor',
    date_time_label: 'Sana va vaqt',
    total_label: 'Jami',
    patient_info: 'Bemor ma’lumotlari',
    name_label: 'Ismingiz',
    name_placeholder: 'Ismingizni kiriting',
    phone_label: 'Telefon raqamingiz',
    ticket_preview: 'Elektron chipta ko‘rinishi',
    digital_ticket: 'Elektron chipta',
    saving: 'Saqlanmoqda...',
    confirm_btn: 'Qabulni tasdiqlash',
    booked_title: 'Qabul rasmiylashtirildi',
    thanks_patient: 'Rahmat, {name}!',
    reminder_promise: 'Qabul vaqtidan 2 soat oldin Telegram orqali eslatma yuboramiz.',
    view_my_appts: 'Qabullarimni ko‘rish',
    err_enter_name: 'Iltimos, ismingizni kiriting',
    err_enter_phone: 'Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX)',
    toast_booked: 'Qabulingiz tasdiqlandi! Chipta № {code}',
    // Ticket Status
    st_pending: 'Yangi • Kutilmoqda',
    st_confirmed: 'Tasdiqlandi ✓',
    st_completed: 'Yakunlandi ✓',
    st_cancelled: 'Bekor qilindi',
    // My Appointments
    my_appts_title: 'Qabullarim',
    items_count: '{n} ta',
    no_appts_title: 'Hozircha qabullaringiz yo‘q',
    no_appts_sub: 'Shifokor va qulay vaqtni 30 soniyada tanlang.',
    book_cta: 'Qabulga yozilish',
    cancel_btn: 'Bekor qilish',
    cancel_wait: 'Kutish...',
    cancel_rule: 'Kamida 2 soat oldin bekor qilish mumkin',
    toast_cancelled: '№ {code} qabul bekor qilindi',
    // Admin Stats
    admin_panel: 'Admin Panel',
    today_week: 'Bugun / Shu hafta',
    kpi_actual: 'Haqiqiy tushum',
    kpi_arrived: 'Keldi',
    kpi_completed_cnt: '{n} ta yakunlangan',
    kpi_expected: 'Kutilayotgan',
    kpi_active: 'Faol',
    kpi_active_cnt: '{n} ta faol yozuv',
    kpi_subs: 'Obunachilar',
    kpi_today_plus: '+{n} bugun',
    kpi_today_appts: 'Bugungi qabullar',
    kpi_today_breakdown: '{c} keldi • {a} kutilmoqda',
    weekly_rev: 'Haftalik tushum',
    weekly_sub: 'So‘nggi 7 kunlik haqiqiy dinamika',
    // Admin Appointments
    appts_mgmt_title: 'Qabullar jadvali',
    block_time_btn: 'Vaqtni yopish',
    tab_new: 'Yangi',
    tab_confirmed: 'Tasdiqlangan',
    tab_completed: 'Yakunlangan',
    empty_appts: 'Bu bo‘limda qabullar mavjud emas.',
    rescheduled_label: 'Ko‘chirilgan:',
    btn_arrived: '✓ Keldi',
    btn_confirm: 'Tasdiqlash',
    btn_confirmed: 'Tasdiqlangan',
    btn_reschedule: '🔄 Vaqtni ko‘chirish',
    modal_pay_title: 'To‘lovni tasdiqlash',
    modal_paid_label: 'Haqiqiy to‘langan summa (so‘m)',
    modal_planned_price: 'Rejalashtirilgan narx:',
    modal_resch_title: '🔄 Vaqtni ko‘chirish',
    modal_new_date: 'Yangi sana',
    modal_new_slot: 'Yangi bo‘sh soat',
    modal_reason: 'Sabab',
    modal_reason_ph: 'Masalan: Shifokor shoshilinch jarrohlikda',
    toast_confirmed: 'Qabul tasdiqlandi ✓',
    toast_completed: 'Tashrif yakunlandi va tushumga qo‘shildi!',
    toast_admin_cancel: 'Qabul bekor qilindi — vaqt bo‘shatildi',
    toast_rescheduled: 'Qabul ko‘chirildi va mijozga xabar yuborildi!',
    err_pick_slot: 'Iltimos, yangi sana va bo‘sh soatni tanlang',
    // Admin Clients
    clients_title: 'Mijozlar bazasi',
    search_ph: 'Ism yoki telefon raqam bo‘yicha qidirish...',
    no_clients: 'Hech qanday mijoz topilmadi.',
    visits_n: '{n} marta kelgan',
    toast_excel: 'Excel (.xlsx) hisobot yuklab olinmoqda...',
    // Admin Settings
    settings_title: 'Sozlamalar',
    settings_sub: 'Band vaqtlarni yopish, xizmatlar va shifokorlar boshqaruvi',
    block_section_title: 'Shifokor vaqtini yopish',
    full_day_chk: 'Butun kunni yopish',
    block_reason_ph: 'Sabab (ixtiyoriy, masalan: Dam olish kuni)',
    block_submit: '🚫 Vaqtni yopish',
    full_day_tag: '(Butun kun)',
    unblock_btn: 'Ochish',
    services_edit_title: 'Xizmatlar va narxlar',
    add_service_title: 'Yangi xizmat qo‘shish',
    service_name_ph: 'Xizmat nomi',
    duration_ph: 'Daq',
    price_ph: 'Narx',
    save_service_btn: 'Xizmatni saqlash',
    doctors_title: 'Shifokorlar',
    add_doctor_title: 'Yangi shifokor qo‘shish',
    doctor_name_ph: 'Dr. Ism Familiya',
    specialty_ph: 'Mutaxassisligi',
    exp_ph: 'Tajriba (yil)',
    add_doctor_btn: 'Shifokorni qo‘shish',
    toast_day_blocked: 'Butun kun yopildi',
    toast_slot_blocked: 'Soat yopildi',
    toast_unblocked: 'Vaqt qayta ochildi',
    toast_price_updated: 'Narx yangilandi',
    toast_service_added: 'Yangi xizmat qo‘shildi',
    toast_doctor_added: 'Yangi shifokor qo‘shildi',
  },
  ru: {
    role_client: 'Клиент',
    role_admin: 'Админ',
    demo_banner: '👁 Демо-режим: В реальной клинике этот раздел виден только руководителю по Telegram ID.',
    loading: 'Загрузка...',
    back: 'Назад',
    close: 'Закрыть',
    save: 'Сохранить',
    cancel: 'Отмена',
    error_generic: 'Произошла ошибка',
    min: 'мин',
    reviews: 'отз.',
    nav_home: 'Главная',
    nav_services: 'Услуги',
    nav_my_appts: 'Мои записи',
    nav_stats: 'Статистика',
    nav_appts: 'Записи',
    nav_clients: 'Клиенты',
    nav_settings: 'Настройки',
    greeting: 'Здравствуйте',
    clinic_subtitle: 'Премиальная стоматологическая клиника',
    clinic_hours: 'Пн–Сб, 09:00–20:00',
    clinic_address: 'Ташкент, Чиланзар',
    open_now: 'Открыто',
    map: 'Карта',
    quick_book_title: 'Быстрая запись на приём',
    quick_book_sub: 'Забронируйте время за 30 секунд',
    popular_services: 'Популярные услуги',
    view_all: 'Все',
    services_title: 'Услуги',
    services_count: '{n} услуг',
    cat_all: 'Все',
    cat_davolash: 'Лечение',
    cat_estetika: 'Эстетика',
    cat_implant: 'Имплант',
    select_btn: 'Выбрать',
    no_services: 'В этой категории пока нет услуг.',
    doctor_time_title: 'Врач и время',
    choose_doctor: 'Выберите врача',
    exp_years: 'стаж {n} лет',
    choose_day: 'Выберите день',
    free_slots: 'Свободное время',
    free_count: '{n} свободно',
    updating_schedule: 'Обновление расписания...',
    day_blocked_prefix: '🚫 Этот день закрыт',
    day_blocked_fallback: '. Пожалуйста, выберите другой день.',
    continue_btn: 'Продолжить →',
    slot_booked: 'Занято',
    slot_closed: 'Закрыто',
    slot_past: 'Прошедшее время',
    confirm_title: 'Подтверждение записи',
    booking_details: 'Детали записи',
    service_label: 'Услуга',
    doctor_label: 'Врач',
    date_time_label: 'Дата и время',
    total_label: 'Итого',
    patient_info: 'Данные пациента',
    name_label: 'Ваше имя',
    name_placeholder: 'Введите ваше имя',
    phone_label: 'Номер телефона',
    ticket_preview: 'Предпросмотр талона',
    digital_ticket: 'Электронный талон',
    saving: 'Сохранение...',
    confirm_btn: 'Подтвердить запись',
    booked_title: 'Запись оформлена',
    thanks_patient: 'Спасибо, {name}!',
    reminder_promise: 'Мы отправим напоминание в Telegram за 2 часа до приёма.',
    view_my_appts: 'Посмотреть мои записи',
    err_enter_name: 'Пожалуйста, введите ваше имя',
    err_enter_phone: 'Введите полный номер телефона (+998 XX XXX XX XX)',
    toast_booked: 'Запись подтверждена! Талон № {code}',
    st_pending: 'Новая • Ожидает',
    st_confirmed: 'Подтверждена ✓',
    st_completed: 'Завершена ✓',
    st_cancelled: 'Отменена',
    my_appts_title: 'Мои записи',
    items_count: '{n} шт.',
    no_appts_title: 'У вас пока нет записей',
    no_appts_sub: 'Выберите врача и удобное время за 30 секунд.',
    book_cta: 'Записаться',
    cancel_btn: 'Отменить',
    cancel_wait: 'Отмена...',
    cancel_rule: 'Отмена возможна минимум за 2 часа',
    toast_cancelled: 'Запись № {code} отменена',
    admin_panel: 'Админ-панель',
    today_week: 'Сегодня / Неделя',
    kpi_actual: 'Факт. выручка',
    kpi_arrived: 'Пришли',
    kpi_completed_cnt: '{n} завершено',
    kpi_expected: 'Ожидается',
    kpi_active: 'Активно',
    kpi_active_cnt: '{n} активных записей',
    kpi_subs: 'Подписчики',
    kpi_today_plus: '+{n} сегодня',
    kpi_today_appts: 'Записи сегодня',
    kpi_today_breakdown: '{c} пришли • {a} ожидаются',
    weekly_rev: 'Выручка за неделю',
    weekly_sub: 'Фактическая динамика за последние 7 дней',
    appts_mgmt_title: 'Расписание записей',
    block_time_btn: 'Закрыть время',
    tab_new: 'Новые',
    tab_confirmed: 'Подтверждённые',
    tab_completed: 'Завершённые',
    empty_appts: 'В этом разделе нет записей.',
    rescheduled_label: 'Перенесена:',
    btn_arrived: '✓ Пришёл',
    btn_confirm: 'Подтвердить',
    btn_confirmed: 'Подтверждена',
    btn_reschedule: '🔄 Перенести время',
    modal_pay_title: 'Подтверждение оплаты',
    modal_paid_label: 'Фактически оплаченная сумма (сум)',
    modal_planned_price: 'Плановая цена:',
    modal_resch_title: '🔄 Перенести время',
    modal_new_date: 'Новая дата',
    modal_new_slot: 'Новое свободное время',
    modal_reason: 'Причина',
    modal_reason_ph: 'Например: Врач на срочной операции',
    toast_confirmed: 'Запись подтверждена ✓',
    toast_completed: 'Визит завершён и добавлен в выручку!',
    toast_admin_cancel: 'Запись отменена — время освобождено',
    toast_rescheduled: 'Запись перенесена и клиент уведомлён!',
    err_pick_slot: 'Выберите новую дату и свободное время',
    clients_title: 'База клиентов',
    search_ph: 'Поиск по имени или телефону...',
    no_clients: 'Клиенты не найдены.',
    visits_n: '{n} визит(ов)',
    toast_excel: 'Скачивание отчёта Excel (.xlsx)...',
    settings_title: 'Настройки',
    settings_sub: 'Закрытие времени, услуги и управление врачами',
    block_section_title: 'Закрыть время врача',
    full_day_chk: 'Закрыть весь день',
    block_reason_ph: 'Причина (необязательно, напр.: Выходной)',
    block_submit: '🚫 Закрыть время',
    full_day_tag: '(Весь день)',
    unblock_btn: 'Открыть',
    services_edit_title: 'Услуги и цены',
    add_service_title: 'Добавить услугу',
    service_name_ph: 'Название услуги',
    duration_ph: 'Мин',
    price_ph: 'Цена',
    save_service_btn: 'Сохранить услугу',
    doctors_title: 'Врачи',
    add_doctor_title: 'Добавить врача',
    doctor_name_ph: 'Др. Имя Фамилия',
    specialty_ph: 'Специальность',
    exp_ph: 'Стаж (лет)',
    add_doctor_btn: 'Добавить врача',
    toast_day_blocked: 'Весь день закрыт',
    toast_slot_blocked: 'Время закрыто',
    toast_unblocked: 'Время снова открыто',
    toast_price_updated: 'Цена обновлена',
    toast_service_added: 'Новая услуга добавлена',
    toast_doctor_added: 'Новый врач добавлен',
  },
  en: {
    role_client: 'Client',
    role_admin: 'Admin',
    demo_banner: '👁 Demo mode: In a real clinic, this section is visible only to the owner’s Telegram ID.',
    loading: 'Loading...',
    back: 'Back',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    error_generic: 'An error occurred',
    min: 'min',
    reviews: 'rev.',
    nav_home: 'Home',
    nav_services: 'Services',
    nav_my_appts: 'Bookings',
    nav_stats: 'Stats',
    nav_appts: 'Schedule',
    nav_clients: 'Clients',
    nav_settings: 'Settings',
    greeting: 'Hello',
    clinic_subtitle: 'Premium dental clinic',
    clinic_hours: 'Mon–Sat, 09:00–20:00',
    clinic_address: 'Tashkent, Chilanzar',
    open_now: 'Open',
    map: 'Map',
    quick_book_title: 'Quick Appointment',
    quick_book_sub: 'Book an open slot in 30 seconds',
    popular_services: 'Popular Services',
    view_all: 'See all',
    services_title: 'Services',
    services_count: '{n} services',
    cat_all: 'All',
    cat_davolash: 'Treatment',
    cat_estetika: 'Aesthetics',
    cat_implant: 'Implants',
    select_btn: 'Select',
    no_services: 'No services in this category yet.',
    doctor_time_title: 'Doctor & Time',
    choose_doctor: 'Choose a doctor',
    exp_years: '{n} yrs exp.',
    choose_day: 'Choose a day',
    free_slots: 'Available times',
    free_count: '{n} open',
    updating_schedule: 'Updating schedule...',
    day_blocked_prefix: '🚫 This day is closed',
    day_blocked_fallback: '. Please pick another date.',
    continue_btn: 'Continue →',
    slot_booked: 'Booked',
    slot_closed: 'Closed',
    slot_past: 'Past time',
    confirm_title: 'Confirm Booking',
    booking_details: 'Booking summary',
    service_label: 'Service',
    doctor_label: 'Doctor',
    date_time_label: 'Date & time',
    total_label: 'Total',
    patient_info: 'Patient details',
    name_label: 'Your name',
    name_placeholder: 'Enter your name',
    phone_label: 'Phone number',
    ticket_preview: 'Digital ticket preview',
    digital_ticket: 'Digital ticket',
    saving: 'Saving...',
    confirm_btn: 'Confirm Booking',
    booked_title: 'Booking Confirmed',
    thanks_patient: 'Thank you, {name}!',
    reminder_promise: 'We will remind you on Telegram 2 hours before your visit.',
    view_my_appts: 'View my bookings',
    err_enter_name: 'Please enter your name',
    err_enter_phone: 'Please enter a full phone number (+998 XX XXX XX XX)',
    toast_booked: 'Booking confirmed! Ticket № {code}',
    st_pending: 'New • Pending',
    st_confirmed: 'Confirmed ✓',
    st_completed: 'Completed ✓',
    st_cancelled: 'Cancelled',
    my_appts_title: 'My Bookings',
    items_count: '{n}',
    no_appts_title: 'No bookings yet',
    no_appts_sub: 'Choose a doctor and time slot in 30 seconds.',
    book_cta: 'Book Appointment',
    cancel_btn: 'Cancel',
    cancel_wait: 'Cancelling...',
    cancel_rule: 'Cancel at least 2 hours before visit',
    toast_cancelled: 'Booking № {code} cancelled',
    admin_panel: 'Admin Panel',
    today_week: 'Today / Week',
    kpi_actual: 'Actual Revenue',
    kpi_arrived: 'Paid',
    kpi_completed_cnt: '{n} completed',
    kpi_expected: 'Expected',
    kpi_active: 'Active',
    kpi_active_cnt: '{n} active bookings',
    kpi_subs: 'Subscribers',
    kpi_today_plus: '+{n} today',
    kpi_today_appts: 'Today’s Bookings',
    kpi_today_breakdown: '{c} arrived • {a} pending',
    weekly_rev: 'Weekly Revenue',
    weekly_sub: 'Actual revenue trend (last 7 days)',
    appts_mgmt_title: 'Appointments',
    block_time_btn: 'Block time',
    tab_new: 'New',
    tab_confirmed: 'Confirmed',
    tab_completed: 'Completed',
    empty_appts: 'No appointments in this tab.',
    rescheduled_label: 'Rescheduled:',
    btn_arrived: '✓ Arrived',
    btn_confirm: 'Confirm',
    btn_confirmed: 'Confirmed',
    btn_reschedule: '🔄 Reschedule',
    modal_pay_title: 'Confirm Payment',
    modal_paid_label: 'Actual amount paid (UZS)',
    modal_planned_price: 'Planned price:',
    modal_resch_title: '🔄 Reschedule Appointment',
    modal_new_date: 'New date',
    modal_new_slot: 'New open slot',
    modal_reason: 'Reason',
    modal_reason_ph: 'e.g. Doctor in urgent surgery',
    toast_confirmed: 'Appointment confirmed ✓',
    toast_completed: 'Visit completed & added to revenue!',
    toast_admin_cancel: 'Appointment cancelled — slot freed',
    toast_rescheduled: 'Rescheduled & patient notified!',
    err_pick_slot: 'Please pick a new date and open slot',
    clients_title: 'Clients CRM',
    search_ph: 'Search by name or phone...',
    no_clients: 'No clients found.',
    visits_n: '{n} visit(s)',
    toast_excel: 'Downloading Excel (.xlsx) report...',
    settings_title: 'Settings',
    settings_sub: 'Block slots, manage services & doctors',
    block_section_title: 'Block Doctor Time',
    full_day_chk: 'Block full day',
    block_reason_ph: 'Reason (optional, e.g. Day off)',
    block_submit: '🚫 Block time',
    full_day_tag: '(Full day)',
    unblock_btn: 'Open',
    services_edit_title: 'Services & Prices',
    add_service_title: 'Add New Service',
    service_name_ph: 'Service name',
    duration_ph: 'Min',
    price_ph: 'Price',
    save_service_btn: 'Save service',
    doctors_title: 'Doctors',
    add_doctor_title: 'Add New Doctor',
    doctor_name_ph: 'Dr. Full Name',
    specialty_ph: 'Specialty',
    exp_ph: 'Exp. (yrs)',
    add_doctor_btn: 'Add doctor',
    toast_day_blocked: 'Full day blocked',
    toast_slot_blocked: 'Slot blocked',
    toast_unblocked: 'Time reopened',
    toast_price_updated: 'Price updated',
    toast_service_added: 'New service added',
    toast_doctor_added: 'New doctor added',
  },
};

export function t(lang, key, vars = null) {
  const code = normalizeLang(lang);
  let str = STRINGS[code]?.[key] ?? STRINGS.uz[key] ?? key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replaceAll(`{${k}}`, String(v));
    });
  }
  return str;
}
