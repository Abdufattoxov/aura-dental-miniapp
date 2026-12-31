from __future__ import annotations

import asyncio
import logging
import sys
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Optional

# Ensure bot/ directory is on sys.path when invoked as `python bot/main.py` from repo root
_BOT_DIR = str(Path(__file__).resolve().parent)
if _BOT_DIR not in sys.path:
    sys.path.insert(0, _BOT_DIR)

import httpx
from aiogram import Bot, Dispatcher
from aiogram.types import BotCommand, MenuButtonWebApp, WebAppInfo
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI, HTTPException, Header, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

from api_models import (
    AppointmentCreateRequest,
    AppointmentStatusUpdateRequest,
    BlockedSlotCreateRequest,
    CancelAppointmentRequest,
    DoctorCreateRequest,
    DoctorUpdateRequest,
    RescheduleAppointmentRequest,
    ServiceCreateRequest,
    ServiceUpdateRequest,
    UserLangRequest,
    UserSyncRequest,
)
from bot_handlers import (
    notify_admins_new_booking,
    notify_client_reschedule,
    notify_client_status_change,
    notify_client_ticket,
    router as bot_router,
    send_appointment_reminder,
    send_old_appointment_reminder,
)
from config import (
    ADMIN_IDS,
    ALLOW_DEV_ADMIN_SWITCH,
    BOT_TOKEN,
    CLINIC_INFO,
    CORS_ORIGINS,
    DEMO_MODE,
    ENABLE_BOT_POLLING,
    FRONTEND_DIST_DIR,
    RENDER_EXTERNAL_URL,
    TASHKENT_TZ,
    WEBAPP_URL,
)
from database import db, now_tashkent_str, today_tashkent_str
from excel_export import build_excel_report

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("aura_dental")

bot: Optional[Bot] = None
dp: Optional[Dispatcher] = None
polling_task: Optional[asyncio.Task] = None
keep_alive_task: Optional[asyncio.Task] = None
scheduler: Optional[AsyncIOScheduler] = None


async def _keep_alive_loop(target_url: str) -> None:
    """Ping RENDER_EXTERNAL_URL/health every 10 minutes so Render Free doesn't sleep."""
    health_url = f"{target_url.rstrip('/')}/health"
    async with httpx.AsyncClient(timeout=15.0) as client:
        while True:
            await asyncio.sleep(600)
            try:
                resp = await client.get(health_url)
                logger.info("Keep-alive ping %s -> %s", health_url, resp.status_code)
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.warning("Keep-alive ping failed: %s", exc)


def _require_admin(x_telegram_user_id: Optional[str], admin_id_query: Optional[int]) -> None:
    if DEMO_MODE:
        return
    uid_str = x_telegram_user_id or (str(admin_id_query) if admin_id_query is not None else "")
    if not uid_str.lstrip("-").isdigit():
        raise HTTPException(status_code=403, detail="Ruxsat berilmagan: faqat administratorlar uchun.")
    uid = int(uid_str)
    if uid not in ADMIN_IDS:
        raise HTTPException(status_code=403, detail="Ruxsat berilmagan: siz administrator emassiz.")


async def _get_appointment_full(appt_id: int) -> Optional[dict[str, Any]]:
    return await db.fetchone(
        """
        SELECT
            a.*,
            s.name AS service_name,
            s.category AS service_category,
            s.duration_min AS service_duration_min,
            d.name AS doctor_name,
            d.specialty AS doctor_specialty,
            d.photo_url AS doctor_photo_url
        FROM appointments a
        JOIN services s ON s.id = a.service_id
        JOIN doctors d ON d.id = a.doctor_id
        WHERE a.id = ?
        """,
        (appt_id,),
    )


async def _check_and_send_reminders() -> None:
    """APScheduler job running every 10 minutes (UTC+5): checks old rescheduled and new reminders."""
    try:
        now_dt = datetime.now(TASHKENT_TZ)
        today_s = now_dt.strftime("%Y-%m-%d")
        tomorrow_s = (now_dt + timedelta(days=1)).strftime("%Y-%m-%d")
        rows = await db.fetchall(
            """
            SELECT
                a.*,
                s.name AS service_name,
                d.name AS doctor_name
            FROM appointments a
            JOIN services s ON s.id = a.service_id
            JOIN doctors d ON d.id = a.doctor_id
            WHERE a.status IN ('pending', 'confirmed')
              AND (
                (a.reminder_sent = 0 AND a.date IN (?, ?))
                OR (a.old_date IS NOT NULL AND a.old_reminder_sent = 0 AND a.old_date IN (?, ?))
              )
            """,
            (today_s, tomorrow_s, today_s, tomorrow_s),
        )
        for row in rows:
            try:
                # 1. Old rescheduled appointment reminder (2h before old_date + old_time_slot)
                if (
                    row.get("old_date")
                    and row.get("old_time_slot")
                    and not row.get("old_reminder_sent")
                ):
                    oy, om, od = map(int, row["old_date"].split("-"))
                    ohh, omm = map(int, row["old_time_slot"].split(":"))
                    old_dt = datetime(oy, om, od, ohh, omm, tzinfo=TASHKENT_TZ)
                    old_diff = (old_dt - now_dt).total_seconds() / 60.0
                    if 0 < old_diff <= 125:
                        sent_old = await send_old_appointment_reminder(bot, row)
                        if sent_old:
                            await db.execute(
                                "UPDATE appointments SET old_reminder_sent = 1, updated_at = ? WHERE id = ?",
                                (now_tashkent_str(), row["id"]),
                            )
                            logger.info("Sent OLD rescheduled reminder for ticket %s", row["ticket_code"])

                # 2. New/current appointment reminder (2h before date + time_slot)
                if not row.get("reminder_sent"):
                    y, m, d = map(int, row["date"].split("-"))
                    hh, mm = map(int, row["time_slot"].split(":"))
                    appt_dt = datetime(y, m, d, hh, mm, tzinfo=TASHKENT_TZ)
                    diff_minutes = (appt_dt - now_dt).total_seconds() / 60.0
                    if 0 < diff_minutes <= 125:
                        sent = await send_appointment_reminder(bot, row)
                        if sent:
                            await db.execute(
                                "UPDATE appointments SET reminder_sent = 1, updated_at = ? WHERE id = ?",
                                (now_tashkent_str(), row["id"]),
                            )
                            logger.info("Sent 2h reminder for ticket %s", row["ticket_code"])
            except Exception as exc:
                logger.warning("Reminder check error for appt %s: %s", row.get("id"), exc)
    except Exception as exc:
        logger.error("Scheduler reminder loop failed: %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global bot, dp, polling_task, keep_alive_task, scheduler

    await db.init()

    if BOT_TOKEN:
        bot = Bot(token=BOT_TOKEN)
        dp = Dispatcher()
        dp.include_router(bot_router)

        try:
            # Step 0.3: Clean up old webhook & commands on startup
            await bot.delete_webhook(drop_pending_updates=True)
            await bot.delete_my_commands()
            await bot.set_my_commands(
                [
                    BotCommand(command="start", description="Botni ishga tushirish"),
                    BotCommand(command="admin", description="Admin boshqaruv paneli"),
                ]
            )
            if WEBAPP_URL.startswith("https://"):
                await bot.set_chat_menu_button(
                    menu_button=MenuButtonWebApp(
                        text="Qabulga yozilish",
                        web_app=WebAppInfo(url=WEBAPP_URL),
                    )
                )
            logger.info("Telegram webhook/commands cleared and updated successfully.")
        except Exception as exc:
            logger.warning("Could not reset Telegram commands/webhook on startup: %s", exc)

        if ENABLE_BOT_POLLING:
            async def _poll():
                try:
                    await dp.start_polling(bot, handle_signals=False)
                except asyncio.CancelledError:
                    pass
                except Exception as exc:
                    logger.error("Bot polling stopped with error: %s", exc)

            polling_task = asyncio.create_task(_poll())
            logger.info("Telegram bot polling started.")

    scheduler = AsyncIOScheduler(timezone=TASHKENT_TZ)
    scheduler.add_job(_check_and_send_reminders, "interval", minutes=10, id="reminders")
    scheduler.start()
    logger.info("APScheduler started (UTC+5 dual 2-hour reminders every 10 min).")

    if RENDER_EXTERNAL_URL.startswith("https://"):
        keep_alive_task = asyncio.create_task(_keep_alive_loop(RENDER_EXTERNAL_URL))
        logger.info("Keep-alive task started for %s/health", RENDER_EXTERNAL_URL)

    yield

    if keep_alive_task:
        keep_alive_task.cancel()
        try:
            await keep_alive_task
        except asyncio.CancelledError:
            pass
    if scheduler:
        scheduler.shutdown(wait=False)
    if polling_task:
        polling_task.cancel()
        try:
            await polling_task
        except asyncio.CancelledError:
            pass
    if bot:
        await bot.session.close()
    await db.close()


app = FastAPI(title="Aura Dental API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "aura-dental-api",
        "database": db.engine_name,
        "timestamp": now_tashkent_str(),
    }


@app.get("/api/clinic")
async def get_clinic_info():
    return CLINIC_INFO


@app.get("/api/me")
async def get_me(
    x_telegram_user_id: Optional[str] = Header(default=None),
    telegram_id: Optional[int] = Query(default=None),
):
    uid_str = x_telegram_user_id or (str(telegram_id) if telegram_id is not None else "")
    uid = int(uid_str) if uid_str.lstrip("-").isdigit() else None
    is_admin = (uid in ADMIN_IDS) if uid is not None else False
    lang = await db.get_user_lang(uid) if uid is not None else "uz"
    return {
        "telegram_id": uid,
        "is_admin": is_admin,
        "demo_mode": DEMO_MODE,
        "can_access_admin": is_admin or DEMO_MODE,
        "lang": lang,
    }


@app.post("/api/user/lang")
async def set_user_language(
    payload: UserLangRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
):
    uid_str = x_telegram_user_id or (str(payload.telegram_id) if payload.telegram_id is not None else "")
    uid = int(uid_str) if uid_str.lstrip("-").isdigit() else None
    if uid is None:
        return {"ok": True, "lang": payload.lang}
    saved = await db.set_user_lang(uid, payload.lang)
    return {"ok": True, "telegram_id": uid, "lang": saved}


@app.post("/api/users/sync")
async def sync_user(payload: UserSyncRequest):
    user = await db.upsert_user(
        telegram_id=payload.telegram_id,
        full_name=payload.full_name,
        username=payload.username,
        phone=payload.phone,
        lang=payload.lang,
    )
    is_admin = payload.telegram_id in ADMIN_IDS
    return {
        "user": user,
        "is_admin": is_admin,
        "demo_mode": DEMO_MODE,
        "can_access_admin": is_admin or DEMO_MODE,
        "lang": user.get("lang") or "uz",
    }


@app.get("/api/services")
async def list_services(
    category: Optional[str] = Query(default=None),
    include_inactive: bool = Query(default=False),
):
    conditions = []
    params: list[Any] = []
    if not include_inactive:
        conditions.append("is_active = 1")
    if category and category != "all":
        conditions.append("category = ?")
        params.append(category)
    where = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    rows = await db.fetchall(f"SELECT * FROM services {where} ORDER BY is_popular DESC, id ASC", tuple(params))
    return rows


@app.get("/api/doctors")
async def list_doctors(include_inactive: bool = Query(default=False)):
    where = "" if include_inactive else "WHERE is_active = 1"
    rows = await db.fetchall(f"SELECT * FROM doctors {where} ORDER BY id ASC")
    return rows


@app.get("/api/slots")
async def get_slots(doctor_id: int = Query(...), date: str = Query(...)):
    doctor = await db.fetchone("SELECT id, name FROM doctors WHERE id = ?", (doctor_id,))
    if not doctor:
        raise HTTPException(status_code=404, detail="Shifokor topilmadi.")
    slot_info = await db.get_available_slots(doctor_id=doctor_id, date=date)
    slots = slot_info["slots"]
    free_count = sum(1 for s in slots if s["available"])
    return {
        "doctor_id": doctor_id,
        "date": date,
        "free_count": free_count,
        "day_blocked": slot_info["day_blocked"],
        "block_reason": slot_info["block_reason"],
        "slots": slots,
    }


@app.post("/api/appointments", status_code=201)
async def create_appointment(payload: AppointmentCreateRequest):
    service = await db.fetchone("SELECT * FROM services WHERE id = ? AND is_active = 1", (payload.service_id,))
    if not service:
        raise HTTPException(status_code=404, detail="Tanlangan xizmat topilmadi.")

    doctor = await db.fetchone("SELECT * FROM doctors WHERE id = ? AND is_active = 1", (payload.doctor_id,))
    if not doctor:
        raise HTTPException(status_code=404, detail="Tanlangan shifokor topilmadi.")

    # Check if admin blocked this day or time slot
    blocked = await db.fetchone(
        """
        SELECT id, time_slot, reason FROM blocked_slots
        WHERE doctor_id = ? AND date = ?
          AND (time_slot IS NULL OR time_slot = '' OR time_slot = ?)
        """,
        (payload.doctor_id, payload.date, payload.time_slot),
    )
    if blocked:
        raise HTTPException(
            status_code=409,
            detail=blocked.get("reason") or "Bu vaqt shifokor tomonidan yopilgan. Boshqa vaqt tanlang.",
        )

    # Explicit Double-Booking check before insert
    conflict = await db.fetchone(
        """
        SELECT id, ticket_code FROM appointments
        WHERE doctor_id = ? AND date = ? AND time_slot = ?
          AND status IN ('pending', 'confirmed')
        """,
        (payload.doctor_id, payload.date, payload.time_slot),
    )
    if conflict:
        raise HTTPException(
            status_code=409,
            detail="Bu vaqt allaqachon band qilingan. Iltimos, boshqa vaqt tanlang.",
        )

    if payload.user_telegram_id:
        await db.upsert_user(
            telegram_id=payload.user_telegram_id,
            full_name=payload.patient_name,
            phone=payload.phone,
            lang=payload.lang,
        )

    appt_lang = payload.lang if payload.lang in ("uz", "ru", "en") else (
        await db.get_user_lang(payload.user_telegram_id) if payload.user_telegram_id else "uz"
    )
    ticket_code = await db.get_next_ticket_code()
    now_s = now_tashkent_str()
    expected_amount = int(service["price"])

    try:
        appt_id = await db.execute_returning_id(
            """
            INSERT INTO appointments (
                ticket_code, user_telegram_id, patient_name, phone,
                service_id, doctor_id, date, time_slot,
                expected_amount, actual_amount, status, notes,
                reminder_sent, lang, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'pending', ?, 0, ?, ?, ?)
            """,
            (
                ticket_code,
                payload.user_telegram_id,
                payload.patient_name.strip(),
                payload.phone.strip(),
                payload.service_id,
                payload.doctor_id,
                payload.date,
                payload.time_slot,
                expected_amount,
                (payload.notes or "").strip(),
                appt_lang,
                now_s,
                now_s,
            ),
        )
    except Exception as exc:
        err_msg = str(exc).lower()
        if "unique" in err_msg or "duplicate" in err_msg:
            raise HTTPException(
                status_code=409,
                detail="Bu vaqt allaqachon band qilingan. Iltimos, boshqa vaqt tanlang.",
            )
        raise

    appt = await _get_appointment_full(appt_id)
    if appt:
        asyncio.create_task(notify_admins_new_booking(bot, appt))
        asyncio.create_task(notify_client_ticket(bot, appt))
    return appt


@app.get("/api/my-appointments")
async def get_my_appointments(telegram_id: int = Query(...)):
    rows = await db.fetchall(
        """
        SELECT
            a.*,
            s.name AS service_name,
            s.duration_min AS service_duration_min,
            d.name AS doctor_name,
            d.specialty AS doctor_specialty,
            d.photo_url AS doctor_photo_url
        FROM appointments a
        JOIN services s ON s.id = a.service_id
        JOIN doctors d ON d.id = a.doctor_id
        WHERE a.user_telegram_id = ?
        ORDER BY a.date DESC, a.time_slot DESC
        """,
        (telegram_id,),
    )
    return rows


@app.post("/api/appointments/{appt_id}/cancel")
async def cancel_my_appointment(appt_id: int, payload: CancelAppointmentRequest):
    appt = await _get_appointment_full(appt_id)
    if not appt:
        raise HTTPException(status_code=404, detail="Qabul topilmadi.")
    if appt["status"] not in ("pending", "confirmed"):
        raise HTTPException(status_code=400, detail="Bu qabulni bekor qilib bo‘lmaydi.")
    if payload.user_telegram_id and appt.get("user_telegram_id") != payload.user_telegram_id:
        raise HTTPException(status_code=403, detail="Siz faqat o‘z qabulingizni bekor qila olasiz.")

    # Must be at least 2 hours before appointment (UTC+5)
    now_dt = datetime.now(TASHKENT_TZ)
    y, m, d = map(int, appt["date"].split("-"))
    hh, mm = map(int, appt["time_slot"].split(":"))
    appt_dt = datetime(y, m, d, hh, mm, tzinfo=TASHKENT_TZ)
    if (appt_dt - now_dt).total_seconds() < 2 * 3600:
        raise HTTPException(
            status_code=400,
            detail="Qabulni kamida 2 soat oldin bekor qilish mumkin. Klinika bilan bog‘laning.",
        )

    await db.execute(
        "UPDATE appointments SET status = 'cancelled', updated_at = ? WHERE id = ?",
        (now_tashkent_str(), appt_id),
    )
    updated = await _get_appointment_full(appt_id)
    if updated:
        asyncio.create_task(notify_client_status_change(bot, updated))
    return updated


# ===================== ADMIN ENDPOINTS =====================

@app.get("/api/admin/stats")
async def admin_stats(
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    today_s = today_tashkent_str()

    appts = await db.fetchall("SELECT date, status, expected_amount, actual_amount FROM appointments")
    # Strict revenue rules:
    expected_revenue = sum(
        int(a["expected_amount"] or 0) for a in appts if a["status"] in ("pending", "confirmed")
    )
    actual_revenue = sum(
        int(a["actual_amount"] if a["actual_amount"] is not None else (a["expected_amount"] or 0))
        for a in appts
        if a["status"] == "completed"
    )
    active_count = sum(1 for a in appts if a["status"] in ("pending", "confirmed"))
    pending_count = sum(1 for a in appts if a["status"] == "pending")
    confirmed_count = sum(1 for a in appts if a["status"] == "confirmed")
    completed_count = sum(1 for a in appts if a["status"] == "completed")

    today_appts = [a for a in appts if a["date"] == today_s and a["status"] != "cancelled"]
    today_completed = sum(1 for a in today_appts if a["status"] == "completed")
    today_active = sum(1 for a in today_appts if a["status"] in ("pending", "confirmed"))

    total_users_row = await db.fetchone("SELECT COUNT(*) AS cnt FROM users")
    today_users_row = await db.fetchone(
        "SELECT COUNT(*) AS cnt FROM users WHERE created_at LIKE ?",
        (f"{today_s}%",),
    )

    # Weekly revenue (last 7 days, UTC+5)
    now_dt = datetime.now(TASHKENT_TZ)
    day_names_uz = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"]
    weekly = []
    weekly_total = 0
    for i in range(6, -1, -1):
        dt = now_dt - timedelta(days=i)
        d_str = dt.strftime("%Y-%m-%d")
        day_sum = sum(
            int(a["actual_amount"] if a["actual_amount"] is not None else (a["expected_amount"] or 0))
            for a in appts
            if a["date"] == d_str and a["status"] == "completed"
        )
        weekly_total += day_sum
        weekly.append(
            {
                "date": d_str,
                "label": day_names_uz[dt.weekday()],
                "revenue": day_sum,
            }
        )

    return {
        "actual_revenue": actual_revenue,
        "expected_revenue": expected_revenue,
        "active_count": active_count,
        "pending_count": pending_count,
        "confirmed_count": confirmed_count,
        "completed_count": completed_count,
        "total_subscribers": int(total_users_row["cnt"]) if total_users_row else 0,
        "today_subscribers": int(today_users_row["cnt"]) if today_users_row else 0,
        "today_appointments": len(today_appts),
        "today_completed": today_completed,
        "today_active": today_active,
        "weekly_total": weekly_total,
        "weekly_revenue": weekly,
    }


@app.get("/api/admin/appointments")
async def admin_list_appointments(
    status: Optional[str] = Query(default=None),
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    params: list[Any] = []
    where = ""
    if status and status != "all":
        where = "WHERE a.status = ?"
        params.append(status)

    rows = await db.fetchall(
        f"""
        SELECT
            a.*,
            s.name AS service_name,
            s.duration_min AS service_duration_min,
            d.name AS doctor_name,
            d.specialty AS doctor_specialty
        FROM appointments a
        JOIN services s ON s.id = a.service_id
        JOIN doctors d ON d.id = a.doctor_id
        {where}
        ORDER BY a.date DESC, a.time_slot ASC
        """,
        tuple(params),
    )
    return rows


@app.post("/api/admin/appointments/{appt_id}/status")
async def admin_update_appointment_status(
    appt_id: int,
    payload: AppointmentStatusUpdateRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    appt = await _get_appointment_full(appt_id)
    if not appt:
        raise HTTPException(status_code=404, detail="Qabul topilmadi.")

    actual_amount = appt.get("actual_amount")
    if payload.status == "completed":
        actual_amount = (
            int(payload.actual_amount)
            if payload.actual_amount is not None
            else int(appt["expected_amount"])
        )
    elif payload.status == "cancelled":
        actual_amount = None

    notes = payload.notes if payload.notes is not None else appt.get("notes", "")
    await db.execute(
        """
        UPDATE appointments
        SET status = ?, actual_amount = ?, notes = ?, updated_at = ?
        WHERE id = ?
        """,
        (payload.status, actual_amount, notes, now_tashkent_str(), appt_id),
    )
    updated = await _get_appointment_full(appt_id)
    if updated:
        asyncio.create_task(notify_client_status_change(bot, updated))
    return updated


@app.post("/api/admin/appointments/{appt_id}/reschedule")
async def admin_reschedule_appointment(
    appt_id: int,
    payload: RescheduleAppointmentRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    appt = await _get_appointment_full(appt_id)
    if not appt:
        raise HTTPException(status_code=404, detail="Qabul topilmadi.")
    if appt["status"] not in ("pending", "confirmed"):
        raise HTTPException(status_code=400, detail="Faqat faol qabulni ko‘chirish mumkin.")

    # Check blocked_slots
    blocked = await db.fetchone(
        """
        SELECT id, reason FROM blocked_slots
        WHERE doctor_id = ? AND date = ?
          AND (time_slot IS NULL OR time_slot = '' OR time_slot = ?)
        """,
        (appt["doctor_id"], payload.new_date, payload.new_time_slot),
    )
    if blocked:
        raise HTTPException(
            status_code=409,
            detail=blocked.get("reason") or "Yangi tanlangan vaqt yopilgan.",
        )

    # Check conflict with another active appointment
    conflict = await db.fetchone(
        """
        SELECT id FROM appointments
        WHERE doctor_id = ? AND date = ? AND time_slot = ?
          AND status IN ('pending', 'confirmed')
          AND id != ?
        """,
        (appt["doctor_id"], payload.new_date, payload.new_time_slot, appt_id),
    )
    if conflict:
        raise HTTPException(
            status_code=409,
            detail="Yangi vaqt allaqachon band qilingan. Boshqa vaqt tanlang.",
        )

    old_date = appt["date"]
    old_time_slot = appt["time_slot"]
    reason = (payload.reason or "").strip() or "Klinika jadvali o‘zgarishi"

    await db.execute(
        """
        UPDATE appointments
        SET old_date = ?,
            old_time_slot = ?,
            reschedule_reason = ?,
            date = ?,
            time_slot = ?,
            reminder_sent = 0,
            old_reminder_sent = 0,
            updated_at = ?
        WHERE id = ?
        """,
        (old_date, old_time_slot, reason, payload.new_date, payload.new_time_slot, now_tashkent_str(), appt_id),
    )
    updated = await _get_appointment_full(appt_id)
    if updated:
        asyncio.create_task(notify_client_reschedule(bot, updated))
    return updated


# Admin Blocked Slots CRUD
@app.get("/api/admin/blocked-slots")
async def admin_list_blocked_slots(
    doctor_id: Optional[int] = Query(default=None),
    date: Optional[str] = Query(default=None),
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    conds = []
    params: list[Any] = []
    if doctor_id is not None:
        conds.append("b.doctor_id = ?")
        params.append(doctor_id)
    if date:
        conds.append("b.date = ?")
        params.append(date)
    where = f"WHERE {' AND '.join(conds)}" if conds else ""
    return await db.fetchall(
        f"""
        SELECT b.*, d.name AS doctor_name
        FROM blocked_slots b
        JOIN doctors d ON d.id = b.doctor_id
        {where}
        ORDER BY b.date DESC, b.time_slot ASC
        """,
        tuple(params),
    )


@app.post("/api/admin/blocked-slots", status_code=201)
async def admin_create_blocked_slot(
    payload: BlockedSlotCreateRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    doc = await db.fetchone("SELECT id, name FROM doctors WHERE id = ?", (payload.doctor_id,))
    if not doc:
        raise HTTPException(status_code=404, detail="Shifokor topilmadi.")
    slot_val = payload.time_slot if payload.time_slot else None
    existing = await db.fetchone(
        """
        SELECT id FROM blocked_slots
        WHERE doctor_id = ? AND date = ? AND (
            (? IS NULL AND (time_slot IS NULL OR time_slot = ''))
            OR time_slot = ?
        )
        """,
        (payload.doctor_id, payload.date, slot_val, slot_val),
    )
    if existing:
        raise HTTPException(status_code=409, detail="Bu vaqt/kun allaqachon yopilgan.")
    bid = await db.execute_returning_id(
        """
        INSERT INTO blocked_slots (doctor_id, date, time_slot, reason, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (payload.doctor_id, payload.date, slot_val, (payload.reason or "").strip(), now_tashkent_str()),
    )
    return await db.fetchone(
        """
        SELECT b.*, d.name AS doctor_name
        FROM blocked_slots b
        JOIN doctors d ON d.id = b.doctor_id
        WHERE b.id = ?
        """,
        (bid,),
    )


@app.delete("/api/admin/blocked-slots/{slot_id}")
async def admin_delete_blocked_slot(
    slot_id: int,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    await db.execute("DELETE FROM blocked_slots WHERE id = ?", (slot_id,))
    return {"ok": True}


async def _query_clients(q: Optional[str] = None) -> list[dict[str, Any]]:
    users = await db.fetchall("SELECT * FROM users ORDER BY created_at DESC")
    appts = await db.fetchall(
        "SELECT user_telegram_id, phone, patient_name, status, expected_amount, actual_amount FROM appointments"
    )

    stats_by_tg: dict[int, dict[str, Any]] = {}
    for a in appts:
        tg_id = a.get("user_telegram_id")
        if tg_id is None:
            continue
        tg_int = int(tg_id)
        entry = stats_by_tg.setdefault(
            tg_int,
            {"visits_count": 0, "total_spent": 0, "phone": a.get("phone")},
        )
        if a["status"] == "completed":
            entry["visits_count"] += 1
            entry["total_spent"] += int(
                a["actual_amount"] if a["actual_amount"] is not None else (a["expected_amount"] or 0)
            )
        if not entry.get("phone") and a.get("phone"):
            entry["phone"] = a["phone"]

    result = []
    search = (q or "").strip().lower()
    for u in users:
        tg_int = int(u["telegram_id"])
        st = stats_by_tg.get(tg_int, {"visits_count": 0, "total_spent": 0, "phone": None})
        phone = u.get("phone") or st.get("phone") or ""
        item = {
            "id": u["id"],
            "telegram_id": tg_int,
            "full_name": u["full_name"],
            "username": u.get("username"),
            "phone": phone,
            "visits_count": st["visits_count"],
            "total_spent": st["total_spent"],
            "created_at": u["created_at"],
        }
        if search:
            haystack = f"{item['full_name']} {phone} {item['username'] or ''}".lower()
            if search not in haystack:
                continue
        result.append(item)

    result.sort(key=lambda x: (x["total_spent"], x["visits_count"], x["created_at"]), reverse=True)
    return result


@app.get("/api/admin/clients")
async def admin_list_clients(
    q: Optional[str] = Query(default=None),
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    return await _query_clients(q)


@app.get("/api/admin/export-excel")
async def admin_export_excel(
    lang: Optional[str] = Query(default="uz"),
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    appts = await db.fetchall(
        """
        SELECT
            a.*,
            s.name AS service_name,
            d.name AS doctor_name
        FROM appointments a
        JOIN services s ON s.id = a.service_id
        JOIN doctors d ON d.id = a.doctor_id
        ORDER BY a.date DESC, a.time_slot ASC
        """
    )
    clients = await _query_clients()
    expected_revenue = sum(
        int(a["expected_amount"] or 0) for a in appts if a["status"] in ("pending", "confirmed")
    )
    actual_revenue = sum(
        int(a["actual_amount"] if a["actual_amount"] is not None else (a["expected_amount"] or 0))
        for a in appts
        if a["status"] == "completed"
    )
    stream = build_excel_report(appts, clients, expected_revenue, actual_revenue, lang=lang or "uz")
    filename = f"aura_dental_hisobot_{today_tashkent_str()}.xlsx"
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# Admin Services CRUD
@app.post("/api/admin/services", status_code=201)
async def admin_create_service(
    payload: ServiceCreateRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    sid = await db.execute_returning_id(
        """
        INSERT INTO services (name, category, duration_min, price, description, icon, is_popular, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            payload.name.strip(),
            payload.category,
            payload.duration_min,
            payload.price,
            (payload.description or "").strip(),
            payload.icon or "sparkles",
            1 if payload.is_popular else 0,
            1 if payload.is_active else 0,
        ),
    )
    return await db.fetchone("SELECT * FROM services WHERE id = ?", (sid,))


@app.put("/api/admin/services/{service_id}")
async def admin_update_service(
    service_id: int,
    payload: ServiceUpdateRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    existing = await db.fetchone("SELECT * FROM services WHERE id = ?", (service_id,))
    if not existing:
        raise HTTPException(status_code=404, detail="Xizmat topilmadi.")
    data = {
        "name": payload.name.strip() if payload.name is not None else existing["name"],
        "category": payload.category if payload.category is not None else existing["category"],
        "duration_min": payload.duration_min if payload.duration_min is not None else existing["duration_min"],
        "price": payload.price if payload.price is not None else existing["price"],
        "description": payload.description if payload.description is not None else existing["description"],
        "icon": payload.icon if payload.icon is not None else existing["icon"],
        "is_popular": (1 if payload.is_popular else 0) if payload.is_popular is not None else existing["is_popular"],
        "is_active": (1 if payload.is_active else 0) if payload.is_active is not None else existing["is_active"],
    }
    await db.execute(
        """
        UPDATE services
        SET name = ?, category = ?, duration_min = ?, price = ?, description = ?, icon = ?, is_popular = ?, is_active = ?
        WHERE id = ?
        """,
        (
            data["name"],
            data["category"],
            data["duration_min"],
            data["price"],
            data["description"],
            data["icon"],
            data["is_popular"],
            data["is_active"],
            service_id,
        ),
    )
    return await db.fetchone("SELECT * FROM services WHERE id = ?", (service_id,))


@app.delete("/api/admin/services/{service_id}")
async def admin_delete_service(
    service_id: int,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    await db.execute("UPDATE services SET is_active = 0 WHERE id = ?", (service_id,))
    return {"ok": True}


# Admin Doctors CRUD
@app.post("/api/admin/doctors", status_code=201)
async def admin_create_doctor(
    payload: DoctorCreateRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    did = await db.execute_returning_id(
        """
        INSERT INTO doctors (name, specialty, experience_years, rating, photo_url, is_active)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            payload.name.strip(),
            payload.specialty.strip(),
            payload.experience_years,
            payload.rating,
            payload.photo_url or "/images/image_1.png",
            1 if payload.is_active else 0,
        ),
    )
    return await db.fetchone("SELECT * FROM doctors WHERE id = ?", (did,))


@app.put("/api/admin/doctors/{doctor_id}")
async def admin_update_doctor(
    doctor_id: int,
    payload: DoctorUpdateRequest,
    x_telegram_user_id: Optional[str] = Header(default=None),
    admin_id: Optional[int] = Query(default=None),
):
    _require_admin(x_telegram_user_id, admin_id)
    existing = await db.fetchone("SELECT * FROM doctors WHERE id = ?", (doctor_id,))
    if not existing:
        raise HTTPException(status_code=404, detail="Shifokor topilmadi.")
    data = {
        "name": payload.name.strip() if payload.name is not None else existing["name"],
        "specialty": payload.specialty.strip() if payload.specialty is not None else existing["specialty"],
        "experience_years": payload.experience_years if payload.experience_years is not None else existing["experience_years"],
        "rating": payload.rating if payload.rating is not None else existing["rating"],
        "photo_url": payload.photo_url if payload.photo_url is not None else existing["photo_url"],
        "is_active": (1 if payload.is_active else 0) if payload.is_active is not None else existing["is_active"],
    }
    await db.execute(
        """
        UPDATE doctors
        SET name = ?, specialty = ?, experience_years = ?, rating = ?, photo_url = ?, is_active = ?
        WHERE id = ?
        """,
        (
            data["name"],
            data["specialty"],
            data["experience_years"],
            data["rating"],
            data["photo_url"],
            data["is_active"],
            doctor_id,
        ),
    )
    return await db.fetchone("SELECT * FROM doctors WHERE id = ?", (doctor_id,))


# ===================== FRONTEND STATIC & SPA FALLBACK =====================

_ASSETS_DIR = FRONTEND_DIST_DIR / "assets"
_IMAGES_DIR = FRONTEND_DIST_DIR / "images"

if _ASSETS_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=str(_ASSETS_DIR)), name="assets")
if _IMAGES_DIR.is_dir():
    app.mount("/images", StaticFiles(directory=str(_IMAGES_DIR)), name="images")


@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    if full_path.startswith("api/") or full_path == "health":
        raise HTTPException(status_code=404, detail="Endpoint topilmadi.")
    if not FRONTEND_DIST_DIR.is_dir():
        return JSONResponse(
            {
                "status": "ok",
                "message": "Aura Dental API ishlamoqda. Frontend build (frontend/dist) topilmadi.",
            }
        )
    candidate = (FRONTEND_DIST_DIR / full_path).resolve()
    try:
        candidate.relative_to(FRONTEND_DIST_DIR.resolve())
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
    except ValueError:
        pass
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(str(index_file))
    raise HTTPException(status_code=404, detail="index.html topilmadi.")


if __name__ == "__main__":
    import uvicorn
    from config import PORT

    uvicorn.run(app, host="0.0.0.0", port=PORT, reload=False)
