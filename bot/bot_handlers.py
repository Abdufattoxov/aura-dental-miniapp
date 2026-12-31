import logging
from typing import Any, Optional

from aiogram import Bot, Router, F
from aiogram.filters import CommandStart, Command
from aiogram.types import (
    CallbackQuery,
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo,
    ReplyKeyboardRemove,
)

from config import ADMIN_IDS, WEBAPP_URL, CLINIC_INFO
from database import db
from i18n import normalize_lang, t, format_price_lang

logger = logging.getLogger(__name__)
router = Router()


def _lang_row(active_lang: str) -> list[InlineKeyboardButton]:
    items = [("uz", "UZ"), ("ru", "RU"), ("en", "EN")]
    return [
        InlineKeyboardButton(
            text=f"• {label} •" if code == active_lang else f"🌐 {label}" if code == "uz" and active_lang != "uz" else label,
            callback_data=f"lang:{code}",
        )
        for code, label in items
    ]


def _build_main_keyboard(is_admin: bool = False, lang: str = "uz") -> InlineKeyboardMarkup:
    buttons = []
    if WEBAPP_URL.startswith("https://"):
        buttons.append(
            [
                InlineKeyboardButton(
                    text=t(lang, "btn_book"),
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            ]
        )
        if is_admin:
            buttons.append(
                [
                    InlineKeyboardButton(
                        text=t(lang, "btn_admin"),
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?mode=admin"),
                    )
                ]
            )
    else:
        buttons.append(
            [
                InlineKeyboardButton(
                    text=t(lang, "btn_map"),
                    url=CLINIC_INFO["map_url"],
                )
            ]
        )
    # Compact inline language switcher (zero-friction, optional)
    buttons.append(_lang_row(lang))
    return InlineKeyboardMarkup(inline_keyboard=buttons)


def _welcome_text(full_name: str, lang: str) -> str:
    text = f"{t(lang, 'welcome_title', name=full_name)}\n\n{t(lang, 'welcome_body')}"
    if not WEBAPP_URL.startswith("https://"):
        text += f"\n\n<i>{t(lang, 'local_hint', url=WEBAPP_URL)}</i>"
    return text


@router.message(CommandStart())
async def cmd_start(message: Message) -> None:
    user = message.from_user
    if user:
        full_name = " ".join(filter(None, [user.first_name, user.last_name])).strip() or "Guest"
        detected = normalize_lang(user.language_code)
        saved_user = await db.upsert_user(
            telegram_id=user.id,
            full_name=full_name,
            username=user.username,
            lang=detected,
        )
        lang = normalize_lang(saved_user.get("lang") or detected)
        is_admin = user.id in ADMIN_IDS
    else:
        full_name = "Guest"
        lang = "uz"
        is_admin = False

    # Eski botdan qolib ketgan reply-tugmalarni (pastki klaviaturani) tozalash
    try:
        cleanup_msg = await message.answer(
            t(lang, "loading_cleanup"),
            parse_mode="HTML",
            reply_markup=ReplyKeyboardRemove(),
        )
        await cleanup_msg.delete()
    except Exception:
        pass

    await message.answer(
        _welcome_text(full_name, lang),
        parse_mode="HTML",
        reply_markup=_build_main_keyboard(is_admin=is_admin, lang=lang),
    )


@router.message(Command("lang"))
async def cmd_lang(message: Message) -> None:
    user = message.from_user
    lang = await db.get_user_lang(user.id) if user else "uz"
    kb = InlineKeyboardMarkup(inline_keyboard=[_lang_row(lang)])
    await message.answer(t(lang, "lang_prompt"), reply_markup=kb)


@router.callback_query(F.data.startswith("lang:"))
async def cb_set_lang(callback: CallbackQuery) -> None:
    new_lang = normalize_lang(callback.data.split(":", 1)[1])
    user = callback.from_user
    if user:
        await db.set_user_lang(user.id, new_lang)
        full_name = " ".join(filter(None, [user.first_name, user.last_name])).strip() or "Guest"
        is_admin = user.id in ADMIN_IDS
    else:
        full_name = "Guest"
        is_admin = False

    await callback.answer(t(new_lang, "lang_updated"))
    if callback.message:
        try:
            await callback.message.edit_text(
                _welcome_text(full_name, new_lang),
                parse_mode="HTML",
                reply_markup=_build_main_keyboard(is_admin=is_admin, lang=new_lang),
            )
        except Exception:
            pass


@router.message(Command("admin"))
async def cmd_admin(message: Message) -> None:
    user = message.from_user
    lang = await db.get_user_lang(user.id) if user else "uz"
    if not user or user.id not in ADMIN_IDS:
        await message.answer(t(lang, "admin_only"))
        return

    await message.answer(
        t(lang, "admin_intro"),
        parse_mode="HTML",
        reply_markup=_build_main_keyboard(is_admin=True, lang=lang),
    )


async def notify_admins_new_booking(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    if bot is None or not ADMIN_IDS:
        return
    price_str = format_price_lang(appt["expected_amount"], "uz")
    text = (
        f"🆕 <b>Yangi qabul!</b> ({appt['ticket_code']})\n\n"
        f"👤 Bemor: <b>{appt['patient_name']}</b>\n"
        f"📞 Telefon: <code>{appt['phone']}</code>\n"
        f"🦷 Xizmat: {appt.get('service_name', '')}\n"
        f"👨‍⚕️ Shifokor: {appt.get('doctor_name', '')}\n"
        f"📅 Sana: <b>{appt['date']}</b> • <b>{appt['time_slot']}</b>\n"
        f"💰 Summa: <b>{price_str}</b>\n"
        f"🌐 Til: {(appt.get('lang') or 'uz').upper()}"
    )
    for admin_id in ADMIN_IDS:
        try:
            await bot.send_message(chat_id=admin_id, text=text, parse_mode="HTML")
        except Exception as exc:
            logger.warning("Failed to notify admin %s: %s", admin_id, exc)


async def _resolve_appt_lang(appt: dict[str, Any]) -> str:
    raw = appt.get("lang")
    if raw in ("uz", "ru", "en"):
        return raw
    tg_id = appt.get("user_telegram_id")
    if tg_id:
        return await db.get_user_lang(int(tg_id))
    return "uz"


async def notify_client_ticket(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return
    lang = await _resolve_appt_lang(appt)
    text = t(
        lang,
        "client_ticket",
        ticket_code=appt["ticket_code"],
        service_name=appt.get("service_name", ""),
        doctor_name=appt.get("doctor_name", ""),
        date=appt["date"],
        time_slot=appt["time_slot"],
        price=format_price_lang(appt["expected_amount"], lang),
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
    except Exception as exc:
        logger.warning("Failed to send ticket to user %s: %s", tg_id, exc)


async def notify_client_status_change(bot: Optional[Bot], appt: dict[str, Any]) -> None:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return
    lang = await _resolve_appt_lang(appt)
    status = appt.get("status")
    if status == "confirmed":
        msg = t(
            lang,
            "status_confirmed",
            ticket_code=appt["ticket_code"],
            date=appt["date"],
            time_slot=appt["time_slot"],
            doctor_name=appt.get("doctor_name", ""),
        )
    elif status == "completed":
        paid = appt.get("actual_amount") or appt.get("expected_amount") or 0
        msg = t(
            lang,
            "status_completed",
            ticket_code=appt["ticket_code"],
            price=format_price_lang(paid, lang),
        )
    elif status == "cancelled":
        msg = t(
            lang,
            "status_cancelled",
            ticket_code=appt["ticket_code"],
            date=appt["date"],
            time_slot=appt["time_slot"],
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
    lang = await _resolve_appt_lang(appt)
    text = t(lang, "new_reminder_msg", time_slot=appt["time_slot"])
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
    lang = await _resolve_appt_lang(appt)
    reason = appt.get("reschedule_reason") or t(lang, "default_reschedule_reason")
    text = t(
        lang,
        "reschedule_msg",
        old_date=appt.get("old_date"),
        old_time_slot=appt.get("old_time_slot"),
        new_date=appt["date"],
        new_time_slot=appt["time_slot"],
        reason=reason,
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
    except Exception as exc:
        logger.warning("Failed to send reschedule notification to %s: %s", tg_id, exc)


async def send_old_appointment_reminder(bot: Optional[Bot], appt: dict[str, Any]) -> bool:
    tg_id = appt.get("user_telegram_id")
    if bot is None or not tg_id:
        return False
    lang = await _resolve_appt_lang(appt)
    reason = appt.get("reschedule_reason") or t(lang, "default_reschedule_reason")
    text = t(
        lang,
        "old_reminder_msg",
        old_time_slot=appt.get("old_time_slot"),
        new_date=appt["date"],
        new_time_slot=appt["time_slot"],
        reason=reason,
    )
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
        return True
    except Exception as exc:
        logger.warning("Failed to send old appointment reminder to %s: %s", tg_id, exc)
        return False
