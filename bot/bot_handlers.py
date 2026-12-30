import logging
from typing import Any, Optional

from aiogram import Bot, Router, F
from aiogram.filters import CommandStart, Command
from aiogram.types import (
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo,
    ReplyKeyboardRemove,
)

from config import ADMIN_IDS, WEBAPP_URL, CLINIC_INFO
from database import db

logger = logging.getLogger(__name__)
router = Router()


def _format_uzs(amount: int) -> str:
    return f"{int(amount):,}".replace(",", " ") + " so‘m"


def _build_main_keyboard(is_admin: bool = False) -> InlineKeyboardMarkup:
    buttons = []
    if WEBAPP_URL.startswith("https://"):
        buttons.append(
            [
                InlineKeyboardButton(
                    text="🦷 Qabulga yozilish",
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            ]
        )
        if is_admin:
            buttons.append(
                [
                    InlineKeyboardButton(
                        text="📊 Admin Panel",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?mode=admin"),
                    )
                ]
            )
    else:
        # Local HTTP fallback so Telegram doesn't reject non-HTTPS WebAppInfo button
        buttons.append(
            [
                InlineKeyboardButton(
                    text="📍 Manzilni xaritada ko‘rish",
                    url=CLINIC_INFO["map_url"],
                )
            ]
        )
    return InlineKeyboardMarkup(inline_keyboard=buttons)


@router.message(CommandStart())
async def cmd_start(message: Message) -> None:
    user = message.from_user
    if user:
        full_name = " ".join(filter(None, [user.first_name, user.last_name])).strip() or "Mehmon"
        await db.upsert_user(
            telegram_id=user.id,
            full_name=full_name,
            username=user.username,
        )
        is_admin = user.id in ADMIN_IDS
    else:
        full_name = "Mehmon"
        is_admin = False

    text = (
        f"Assalomu alaykum, <b>{full_name}</b>! 👋\n\n"
        f"<b>Aura Dental</b> — premium stomatologiya klinikasining rasmiy botiga xush kelibsiz.\n\n"
        f"🕒 Ish vaqti: {CLINIC_INFO['hours']}\n"
        f"📍 Manzil: {CLINIC_INFO['address']}\n\n"
        "Qabulga yozilish uchun quyidagi tugmani bosing:"
    )
    if not WEBAPP_URL.startswith("https://"):
        text += f"\n\n<i>ℹ️ Lokal test havolasi: {WEBAPP_URL}</i>"

    # Eski botdan qolib ketgan reply-tugmalarni (pastki klaviaturani) tozalash
    try:
        cleanup_msg = await message.answer(
            "🦷 <b>Aura Dental</b> yuklanmoqda...",
            parse_mode="HTML",
            reply_markup=ReplyKeyboardRemove(),
        )
        await cleanup_msg.delete()
    except Exception:
        pass

    await message.answer(
        text,
        parse_mode="HTML",
        reply_markup=_build_main_keyboard(is_admin=is_admin),
    )


@router.message(Command("admin"))
async def cmd_admin(message: Message) -> None:
    user = message.from_user
    if not user or user.id not in ADMIN_IDS:
        await message.answer("Kechirasiz, bu bo‘lim faqat administratorlar uchun.")
        return

    await message.answer(
        "📊 <b>Aura Dental — Admin Panel</b>\nQuyidagi tugma orqali boshqaruv panelini oching:",
        parse_mode="HTML",
        reply_markup=_build_main_keyboard(is_admin=True),
    )


async def notify_admins_new_booking(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    if bot is None or not ADMIN_IDS:
        return
    text = (
        f"🆕 <b>Yangi qabul!</b> ({appt['ticket_code']})\n\n"
        f"👤 Bemor: <b>{appt['patient_name']}</b>\n"
        f"📞 Telefon: <code>{appt['phone']}</code>\n"
        f"🦷 Xizmat: {appt.get('service_name', '')}\n"
        f"👨‍⚕️ Shifokor: {appt.get('doctor_name', '')}\n"
        f"📅 Sana: <b>{appt['date']}</b> • <b>{appt['time_slot']}</b>\n"
        f"💰 Summa: <b>{_format_uzs(appt['expected_amount'])}</b>"
    )
    for admin_id in ADMIN_IDS:
        try:
            await bot.send_message(chat_id=admin_id, text=text, parse_mode="HTML")
        except Exception as exc:
            logger.warning("Failed to notify admin %s: %s", admin_id, exc)


async def notify_client_ticket(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return
    text = (
        f"✅ <b>Qabulingiz ro‘yxatga olindi!</b>\n\n"
        f"🎫 Elektron chipta: <b>№ {appt['ticket_code']}</b>\n"
        f"🦷 Xizmat: {appt.get('service_name', '')}\n"
        f"👨‍⚕️ Shifokor: {appt.get('doctor_name', '')}\n"
        f"📅 Sana va vaqt: <b>{appt['date']}, {appt['time_slot']}</b>\n"
        f"💰 Narxi: <b>{_format_uzs(appt['expected_amount'])}</b>\n"
        f"📍 Manzil: {CLINIC_INFO['address']}\n\n"
        "<i>Qabuldan 2 soat oldin sizga eslatma yuboramiz.</i>"
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
    except Exception as exc:
        logger.warning("Failed to send ticket to user %s: %s", tg_id, exc)


async def notify_client_status_change(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return
    status = appt.get("status")
    if status == "confirmed":
        msg = (
            f"🎉 <b>Qabulingiz tasdiqlandi!</b>\n"
            f"🎫 Chipta: <b>№ {appt['ticket_code']}</b>\n"
            f"📅 {appt['date']} • {appt['time_slot']}\n"
            f"👨‍⚕️ {appt.get('doctor_name', '')}\n"
            f"Sizni kutib qolamiz!"
        )
    elif status == "completed":
        paid = appt.get("actual_amount") or appt.get("expected_amount") or 0
        msg = (
            f"✨ <b>Tashrifingiz uchun rahmat!</b>\n"
            f"🎫 Chipta: <b>№ {appt['ticket_code']}</b>\n"
            f"💰 To‘langan summa: <b>{_format_uzs(paid)}</b>\n"
            f"Salomat bo‘ling! — Aura Dental"
        )
    elif status == "cancelled":
        msg = (
            f"❌ <b>Qabulingiz bekor qilindi.</b>\n"
            f"🎫 Chipta: <b>№ {appt['ticket_code']}</b>\n"
            f"📅 {appt['date']} • {appt['time_slot']}\n"
            "Yangi vaqtga istalgan paytda yozilishingiz mumkin."
        )
    else:
        return

    try:
        await bot.send_message(chat_id=int(tg_id), text=msg, parse_mode="HTML")
    except Exception as exc:
        logger.warning("Failed to notify client %s status change: %s", tg_id, exc)


async def send_appointment_reminder(bot: Optional[Bot], appt: dict[str, Any]) -> bool:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return False
    text = (
        f"⏰ Eslatma: 2 soatdan keyin ({appt['time_slot']}) Aura Dental klinikasida qabulingiz bor!"
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
        return True
    except Exception as exc:
        logger.warning("Failed to send reminder to %s: %s", tg_id, exc)
        return False


async def notify_client_reschedule(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return
    reason = appt.get("reschedule_reason") or "Klinika jadvali o‘zgarishi"
    text = (
        "🔄 <b>Qabulingiz vaqti o‘zgartirildi!</b>\n"
        f"📌 Eski vaqt: {appt.get('old_date')} {appt.get('old_time_slot')}\n"
        f"✅ Yangi vaqt: <b>{appt['date']} {appt['time_slot']}</b>\n"
        f"📝 Sabab: {reason}"
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
    except Exception as exc:
        logger.warning("Failed to send reschedule notification to %s: %s", tg_id, exc)


async def send_old_appointment_reminder(bot: Optional[Bot], appt: dict[str, Any]) -> bool:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return False
    reason = appt.get("reschedule_reason") or "Klinika jadvali o‘zgarishi"
    text = (
        f"⚠️ Eslatma: Bugungi soat {appt.get('old_time_slot')} dagi qabulingiz "
        f"<b>{appt['date']} soat {appt['time_slot']}</b> ga ko‘chirilgan "
        f"(Sabab: {reason}). Iltimos, yangi belgilangan vaqtda keling!"
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
        return True
    except Exception as exc:
        logger.warning("Failed to send old appointment reminder to %s: %s", tg_id, exc)
        return False
