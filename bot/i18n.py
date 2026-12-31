from __future__ import annotations

from typing import Any

SUPPORTED_LANGS = ("uz", "ru", "en")


def normalize_lang(code: str | None) -> str:
    """Zero-friction Telegram language_code detection: ru -> ru, en -> en, else uz."""
    if not code:
        return "uz"
    c = str(code).strip().lower()
    if c.startswith("ru"):
        return "ru"
    if c.startswith("en"):
        return "en"
    return "uz"


MESSAGES: dict[str, dict[str, str]] = {
    "uz": {
        "welcome_title": "Assalomu alaykum, <b>{name}</b>! 👋",
        "welcome_body": (
            "<b>Aura Dental</b> — premium stomatologiya klinikasining rasmiy botiga xush kelibsiz.\n\n"
            "🕒 Ish vaqti: Du–Sha, 09:00–20:00\n"
            "📍 Manzil: Toshkent, Chilonzor\n\n"
            "Qabulga yozilish uchun quyidagi tugmani bosing:"
        ),
        "btn_book": "🦷 Qabulga yozilish",
        "btn_admin": "📊 Admin Panel",
        "btn_map": "📍 Manzilni xaritada ko‘rish",
        "local_hint": "ℹ️ Lokal test havolasi: {url}",
        "admin_only": "Kechirasiz, bu bo‘lim faqat administratorlar uchun.",
        "admin_intro": "📊 <b>Aura Dental — Admin Panel</b>\nQuyidagi tugma orqali boshqaruv panelini oching:",
        "lang_prompt": "🌐 Tilni tanlang / Выберите язык / Choose language:",
        "lang_updated": "✅ Til o‘zbekchaga o‘zgartirildi.",
        "loading_cleanup": "🦷 <b>Aura Dental</b> yuklanmoqda...",
        "client_ticket": (
            "✅ <b>Qabulingiz ro‘yxatga olindi!</b>\n\n"
            "🎫 Elektron chipta: <b>№ {ticket_code}</b>\n"
            "🦷 Xizmat: {service_name}\n"
            "👨‍⚕️ Shifokor: {doctor_name}\n"
            "📅 Sana va vaqt: <b>{date}, {time_slot}</b>\n"
            "💰 Narxi: <b>{price}</b>\n"
            "📍 Manzil: Toshkent, Chilonzor\n\n"
            "<i>Qabuldan 2 soat oldin sizga eslatma yuboramiz.</i>"
        ),
        "status_confirmed": (
            "🎉 <b>Qabulingiz tasdiqlandi!</b>\n"
            "🎫 Chipta: <b>№ {ticket_code}</b>\n"
            "📅 {date} • {time_slot}\n"
            "👨‍⚕️ {doctor_name}\n"
            "Sizni kutib qolamiz!"
        ),
        "status_completed": (
            "✨ <b>Tashrifingiz uchun rahmat!</b>\n"
            "🎫 Chipta: <b>№ {ticket_code}</b>\n"
            "💰 To‘langan summa: <b>{price}</b>\n"
            "Salomat bo‘ling! — Aura Dental"
        ),
        "status_cancelled": (
            "❌ <b>Qabulingiz bekor qilindi.</b>\n"
            "🎫 Chipta: <b>№ {ticket_code}</b>\n"
            "📅 {date} • {time_slot}\n"
            "Yangi vaqtga istalgan paytda yozilishingiz mumkin."
        ),
        "reschedule_msg": (
            "🔄 <b>Qabulingiz vaqti o‘zgartirildi!</b>\n"
            "📌 Eski vaqt: {old_date} {old_time_slot}\n"
            "✅ Yangi vaqt: <b>{new_date} {new_time_slot}</b>\n"
            "📝 Sabab: {reason}"
        ),
        "old_reminder_msg": (
            "⚠️ Eslatma: Bugungi soat {old_time_slot} dagi qabulingiz "
            "<b>{new_date} soat {new_time_slot}</b> ga ko‘chirilgan "
            "(Sabab: {reason}). Iltimos, yangi belgilangan vaqtda keling!"
        ),
        "new_reminder_msg": (
            "⏰ Eslatma: 2 soatdan keyin ({time_slot}) Aura Dental klinikasida qabulingiz bor!"
        ),
        "default_reschedule_reason": "Klinika jadvali o‘zgarishi",
        "currency": "so‘m",
    },
    "ru": {
        "welcome_title": "Здравствуйте, <b>{name}</b>! 👋",
        "welcome_body": (
            "Добро пожаловать в официальный бот премиум-стоматологии <b>Aura Dental</b>.\n\n"
            "🕒 Часы работы: Пн–Сб, 09:00–20:00\n"
            "📍 Адрес: Ташкент, Чиланзар\n\n"
            "Нажмите кнопку ниже, чтобы записаться на приём:"
        ),
        "btn_book": "🦷 Записаться на приём",
        "btn_admin": "📊 Админ-панель",
        "btn_map": "📍 Открыть на карте",
        "local_hint": "ℹ️ Локальная ссылка: {url}",
        "admin_only": "Извините, этот раздел доступен только администраторам.",
        "admin_intro": "📊 <b>Aura Dental — Админ-панель</b>\nНажмите кнопку ниже, чтобы открыть панель управления:",
        "lang_prompt": "🌐 Tilni tanlang / Выберите язык / Choose language:",
        "lang_updated": "✅ Язык изменён на русский.",
        "loading_cleanup": "🦷 <b>Aura Dental</b> загружается...",
        "client_ticket": (
            "✅ <b>Ваша запись оформлена!</b>\n\n"
            "🎫 Электронный талон: <b>№ {ticket_code}</b>\n"
            "🦷 Услуга: {service_name}\n"
            "👨‍⚕️ Врач: {doctor_name}\n"
            "📅 Дата и время: <b>{date}, {time_slot}</b>\n"
            "💰 Стоимость: <b>{price}</b>\n"
            "📍 Адрес: Ташкент, Чиланзар\n\n"
            "<i>Мы напомним вам за 2 часа до приёма.</i>"
        ),
        "status_confirmed": (
            "🎉 <b>Ваша запись подтверждена!</b>\n"
            "🎫 Талон: <b>№ {ticket_code}</b>\n"
            "📅 {date} • {time_slot}\n"
            "👨‍⚕️ {doctor_name}\n"
            "Ждём вас!"
        ),
        "status_completed": (
            "✨ <b>Спасибо за визит!</b>\n"
            "🎫 Талон: <b>№ {ticket_code}</b>\n"
            "💰 Оплаченная сумма: <b>{price}</b>\n"
            "Будьте здоровы! — Aura Dental"
        ),
        "status_cancelled": (
            "❌ <b>Ваша запись отменена.</b>\n"
            "🎫 Талон: <b>№ {ticket_code}</b>\n"
            "📅 {date} • {time_slot}\n"
            "Вы можете записаться на другое время в любое удобное время."
        ),
        "reschedule_msg": (
            "🔄 <b>Ваша запись перенесена!</b>\n"
            "📌 Старое время: {old_date} {old_time_slot}\n"
            "✅ Новое время: <b>{new_date} {new_time_slot}</b>\n"
            "📝 Причина: {reason}"
        ),
        "old_reminder_msg": (
            "⚠️ Напоминание: Ваша запись на сегодня в {old_time_slot} перенесена на "
            "<b>{new_date} в {new_time_slot}</b> "
            "(Причина: {reason}). Пожалуйста, приходите в новое назначенное время!"
        ),
        "new_reminder_msg": (
            "⏰ Напоминание: Через 2 часа ({time_slot}) у вас приём в клинике Aura Dental!"
        ),
        "default_reschedule_reason": "Изменение графика клиники",
        "currency": "сум",
    },
    "en": {
        "welcome_title": "Hello, <b>{name}</b>! 👋",
        "welcome_body": (
            "Welcome to the official bot of <b>Aura Dental</b> premium dental clinic.\n\n"
            "🕒 Hours: Mon–Sat, 09:00–20:00\n"
            "📍 Location: Tashkent, Chilanzar\n\n"
            "Tap the button below to book your appointment:"
        ),
        "btn_book": "🦷 Book Appointment",
        "btn_admin": "📊 Admin Panel",
        "btn_map": "📍 Open on Map",
        "local_hint": "ℹ️ Local test URL: {url}",
        "admin_only": "Sorry, this section is available to administrators only.",
        "admin_intro": "📊 <b>Aura Dental — Admin Panel</b>\nTap the button below to open the management panel:",
        "lang_prompt": "🌐 Tilni tanlang / Выберите язык / Choose language:",
        "lang_updated": "✅ Language switched to English.",
        "loading_cleanup": "🦷 <b>Aura Dental</b> is loading...",
        "client_ticket": (
            "✅ <b>Your appointment is booked!</b>\n\n"
            "🎫 Digital ticket: <b>№ {ticket_code}</b>\n"
            "🦷 Service: {service_name}\n"
            "👨‍⚕️ Doctor: {doctor_name}\n"
            "📅 Date & time: <b>{date}, {time_slot}</b>\n"
            "💰 Price: <b>{price}</b>\n"
            "📍 Location: Tashkent, Chilanzar\n\n"
            "<i>We will send you a reminder 2 hours before your visit.</i>"
        ),
        "status_confirmed": (
            "🎉 <b>Your appointment is confirmed!</b>\n"
            "🎫 Ticket: <b>№ {ticket_code}</b>\n"
            "📅 {date} • {time_slot}\n"
            "👨‍⚕️ {doctor_name}\n"
            "We look forward to seeing you!"
        ),
        "status_completed": (
            "✨ <b>Thank you for visiting!</b>\n"
            "🎫 Ticket: <b>№ {ticket_code}</b>\n"
            "💰 Amount paid: <b>{price}</b>\n"
            "Wishing you a healthy smile! — Aura Dental"
        ),
        "status_cancelled": (
            "❌ <b>Your appointment has been cancelled.</b>\n"
            "🎫 Ticket: <b>№ {ticket_code}</b>\n"
            "📅 {date} • {time_slot}\n"
            "You can book a new time whenever you like."
        ),
        "reschedule_msg": (
            "🔄 <b>Your appointment has been rescheduled!</b>\n"
            "📌 Previous time: {old_date} {old_time_slot}\n"
            "✅ New time: <b>{new_date} {new_time_slot}</b>\n"
            "📝 Reason: {reason}"
        ),
        "old_reminder_msg": (
            "⚠️ Reminder: Your appointment originally scheduled for {old_time_slot} today has been moved to "
            "<b>{new_date} at {new_time_slot}</b> "
            "(Reason: {reason}). Please arrive at the new scheduled time!"
        ),
        "new_reminder_msg": (
            "⏰ Reminder: Your appointment at Aura Dental is in 2 hours ({time_slot})!"
        ),
        "default_reschedule_reason": "Clinic schedule change",
        "currency": "UZS",
    },
}


def t(lang: str | None, key: str, **kwargs: Any) -> str:
    code = normalize_lang(lang)
    template = MESSAGES.get(code, MESSAGES["uz"]).get(key) or MESSAGES["uz"].get(key, key)
    return template.format(**kwargs) if kwargs else template


def format_price_lang(amount: int | float, lang: str | None = "uz") -> str:
    num_str = f"{int(amount):,}".replace(",", " ")
    return f"{num_str} {t(lang, 'currency')}"
