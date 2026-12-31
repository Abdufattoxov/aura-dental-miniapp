from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any, Optional

import aiosqlite

from config import DATABASE_URL, SQLITE_PATH, TASHKENT_TZ, DEFAULT_TIME_SLOTS

try:
    import asyncpg
except ImportError:
    asyncpg = None  # type: ignore

logger = logging.getLogger(__name__)


def now_tashkent_str() -> str:
    return datetime.now(TASHKENT_TZ).strftime("%Y-%m-%d %H:%M:%S")


def today_tashkent_str() -> str:
    return datetime.now(TASHKENT_TZ).strftime("%Y-%m-%d")


class Database:
    """Async Dual-DB layer: PostgreSQL (asyncpg) if DATABASE_URL is set, else SQLite (aiosqlite)."""

    def __init__(self) -> None:
        self.is_postgres = bool(
            DATABASE_URL
            and (
                DATABASE_URL.startswith("postgres://")
                or DATABASE_URL.startswith("postgresql://")
            )
        )
        self._pg_pool: Optional[Any] = None
        self._sqlite_conn: Optional[aiosqlite.Connection] = None

    @property
    def engine_name(self) -> str:
        return "postgresql" if self.is_postgres else "sqlite"

    def _convert_query(self, query: str) -> str:
        if not self.is_postgres:
            return query
        out = []
        idx = 1
        in_str = False
        for ch in query:
            if ch == "'":
                in_str = not in_str
                out.append(ch)
            elif ch == "?" and not in_str:
                out.append(f"${idx}")
                idx += 1
            else:
                out.append(ch)
        return "".join(out)

    async def init(self) -> None:
        if self.is_postgres:
            if asyncpg is None:
                raise RuntimeError("asyncpg is not installed but DATABASE_URL is set.")
            self._pg_pool = await asyncpg.create_pool(dsn=DATABASE_URL, min_size=1, max_size=5)
            logger.info("Connected to PostgreSQL database.")
        else:
            self._sqlite_conn = await aiosqlite.connect(SQLITE_PATH)
            self._sqlite_conn.row_factory = aiosqlite.Row
            await self._sqlite_conn.execute("PRAGMA journal_mode=WAL;")
            await self._sqlite_conn.execute("PRAGMA foreign_keys=ON;")
            logger.info("Connected to SQLite database: %s", SQLITE_PATH)

        await self._create_schema()
        await self._seed_if_empty()

    async def close(self) -> None:
        if self._pg_pool is not None:
            await self._pg_pool.close()
            self._pg_pool = None
        if self._sqlite_conn is not None:
            await self._sqlite_conn.close()
            self._sqlite_conn = None

    async def execute(self, query: str, params: tuple[Any, ...] = ()) -> None:
        q = self._convert_query(query)
        if self.is_postgres:
            async with self._pg_pool.acquire() as conn:
                await conn.execute(q, *params)
        else:
            await self._sqlite_conn.execute(q, params)
            await self._sqlite_conn.commit()

    async def execute_returning_id(self, query: str, params: tuple[Any, ...] = ()) -> int:
        if self.is_postgres:
            q = self._convert_query(query) + " RETURNING id"
            async with self._pg_pool.acquire() as conn:
                val = await conn.fetchval(q, *params)
                return int(val)
        else:
            cur = await self._sqlite_conn.execute(query, params)
            await self._sqlite_conn.commit()
            return int(cur.lastrowid)

    async def fetchone(self, query: str, params: tuple[Any, ...] = ()) -> Optional[dict[str, Any]]:
        q = self._convert_query(query)
        if self.is_postgres:
            async with self._pg_pool.acquire() as conn:
                row = await conn.fetchrow(q, *params)
                return dict(row) if row is not None else None
        else:
            cur = await self._sqlite_conn.execute(q, params)
            row = await cur.fetchone()
            return dict(row) if row is not None else None

    async def fetchall(self, query: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
        q = self._convert_query(query)
        if self.is_postgres:
            async with self._pg_pool.acquire() as conn:
                rows = await conn.fetch(q, *params)
                return [dict(r) for r in rows]
        else:
            cur = await self._sqlite_conn.execute(q, params)
            rows = await cur.fetchall()
            return [dict(r) for r in rows]

    async def _create_schema(self) -> None:
        if self.is_postgres:
            pk = "SERIAL PRIMARY KEY"
            int_type = "INTEGER"
            bigint_type = "BIGINT"
        else:
            pk = "INTEGER PRIMARY KEY AUTOINCREMENT"
            int_type = "INTEGER"
            bigint_type = "INTEGER"

        await self.execute(
            f"""
            CREATE TABLE IF NOT EXISTS users (
                id {pk},
                telegram_id {bigint_type} UNIQUE NOT NULL,
                full_name TEXT NOT NULL,
                username TEXT,
                phone TEXT,
                lang TEXT NOT NULL DEFAULT 'uz',
                created_at TEXT NOT NULL
            )
            """
        )

        # Safe migration for users.lang
        try:
            if self.is_postgres:
                await self.execute(
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'uz'"
                )
            else:
                ucols = await self.fetchall("PRAGMA table_info(users)")
                if "lang" not in {c["name"] for c in ucols}:
                    await self.execute(
                        "ALTER TABLE users ADD COLUMN lang TEXT NOT NULL DEFAULT 'uz'"
                    )
        except Exception as exc:
            logger.warning("Migration warning for users.lang: %s", exc)

        await self.execute(
            f"""
            CREATE TABLE IF NOT EXISTS services (
                id {pk},
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                duration_min {int_type} NOT NULL,
                price {int_type} NOT NULL,
                description TEXT DEFAULT '',
                icon TEXT DEFAULT 'sparkles',
                is_popular {int_type} DEFAULT 0,
                is_active {int_type} DEFAULT 1
            )
            """
        )

        await self.execute(
            f"""
            CREATE TABLE IF NOT EXISTS doctors (
                id {pk},
                name TEXT NOT NULL,
                specialty TEXT NOT NULL,
                experience_years {int_type} NOT NULL DEFAULT 3,
                rating REAL NOT NULL DEFAULT 4.9,
                photo_url TEXT DEFAULT '/images/image_1.png',
                is_active {int_type} DEFAULT 1
            )
            """
        )

        await self.execute(
            f"""
            CREATE TABLE IF NOT EXISTS appointments (
                id {pk},
                ticket_code TEXT UNIQUE NOT NULL,
                user_telegram_id {bigint_type},
                patient_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                service_id {int_type} NOT NULL REFERENCES services(id),
                doctor_id {int_type} NOT NULL REFERENCES doctors(id),
                date TEXT NOT NULL,
                time_slot TEXT NOT NULL,
                expected_amount {int_type} NOT NULL,
                actual_amount {int_type},
                status TEXT NOT NULL DEFAULT 'pending',
                notes TEXT DEFAULT '',
                reminder_sent {int_type} NOT NULL DEFAULT 0,
                old_date TEXT,
                old_time_slot TEXT,
                reschedule_reason TEXT,
                old_reminder_sent {int_type} NOT NULL DEFAULT 0,
                lang TEXT NOT NULL DEFAULT 'uz',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )

        # Safe migrations for existing databases (preserve all existing data)
        for col_name, col_def in [
            ("old_date", "TEXT"),
            ("old_time_slot", "TEXT"),
            ("reschedule_reason", "TEXT"),
            ("old_reminder_sent", f"{int_type} NOT NULL DEFAULT 0"),
            ("lang", "TEXT NOT NULL DEFAULT 'uz'"),
        ]:
            try:
                if self.is_postgres:
                    await self.execute(
                        f"ALTER TABLE appointments ADD COLUMN IF NOT EXISTS {col_name} {col_def}"
                    )
                else:
                    cols = await self.fetchall("PRAGMA table_info(appointments)")
                    existing_cols = {c["name"] for c in cols}
                    if col_name not in existing_cols:
                        await self.execute(
                            f"ALTER TABLE appointments ADD COLUMN {col_name} {col_def}"
                        )
            except Exception as exc:
                logger.warning("Migration warning for column %s: %s", col_name, exc)

        await self.execute(
            f"""
            CREATE TABLE IF NOT EXISTS blocked_slots (
                id {pk},
                doctor_id {int_type} NOT NULL REFERENCES doctors(id),
                date TEXT NOT NULL,
                time_slot TEXT,
                reason TEXT DEFAULT '',
                created_at TEXT NOT NULL
            )
            """
        )

        # Strict partial unique index for active appointments (Double-Booking protection!)
        await self.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS idx_active_slot_unique
            ON appointments(doctor_id, date, time_slot)
            WHERE status IN ('pending', 'confirmed')
            """
        )

    async def _seed_if_empty(self) -> None:
        svc_count = await self.fetchone("SELECT COUNT(*) AS cnt FROM services")
        if svc_count and int(svc_count["cnt"]) == 0:
            services = [
                (
                    "Birlamchi ko‘rik va konsultatsiya",
                    "davolash",
                    20,
                    100000,
                    "To‘liq diagnostika va shaxsiy davolash rejasi",
                    "stethoscope",
                    1,
                    1,
                ),
                (
                    "AirFlow tish tozalash",
                    "estetika",
                    45,
                    350000,
                    "Tish toshi va dog‘lardan professional tozalash",
                    "sparkles",
                    1,
                    1,
                ),
                (
                    "Kariesni og‘riqsiz davolash",
                    "davolash",
                    50,
                    400000,
                    "Zamonaviy anesteziya va sifatli plomba",
                    "shield",
                    0,
                    1,
                ),
                (
                    "Lazerli tish oqartirish",
                    "estetika",
                    60,
                    1200000,
                    "Bir seansda 4–6 tonnagacha yorqinroq tabassum",
                    "sun",
                    1,
                    1,
                ),
                (
                    "Implant o‘rnatish (Osstem)",
                    "implant",
                    90,
                    3500000,
                    "Koreya ishlab chiqarishi, umrbod kafolat",
                    "plus",
                    0,
                    1,
                ),
                (
                    "Sirkoniy toj (Koronka)",
                    "implant",
                    60,
                    1800000,
                    "Tabiiy ko‘rinish va yuqori mustahkamlik",
                    "gem",
                    0,
                    1,
                ),
            ]
            for s in services:
                await self.execute(
                    """
                    INSERT INTO services (name, category, duration_min, price, description, icon, is_popular, is_active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    s,
                )

        doc_count = await self.fetchone("SELECT COUNT(*) AS cnt FROM doctors")
        if doc_count and int(doc_count["cnt"]) == 0:
            doctors = [
                ("Dr. Sardor Rahimov", "Terapevt", 8, 4.9, "/images/image_1.png", 1),
                ("Dr. Malika Karimova", "Ortodont", 6, 5.0, "/images/image_2.png", 1),
            ]
            for d in doctors:
                await self.execute(
                    """
                    INSERT INTO doctors (name, specialty, experience_years, rating, photo_url, is_active)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    d,
                )

        # Seed demo users & appointments only when completely empty
        appt_count = await self.fetchone("SELECT COUNT(*) AS cnt FROM appointments")
        if appt_count and int(appt_count["cnt"]) == 0:
            now_dt = datetime.now(TASHKENT_TZ)
            today = now_dt.strftime("%Y-%m-%d")
            yesterday = (now_dt - timedelta(days=1)).strftime("%Y-%m-%d")
            two_days_ago = (now_dt - timedelta(days=2)).strftime("%Y-%m-%d")
            tomorrow = (now_dt + timedelta(days=1)).strftime("%Y-%m-%d")
            ts_now = now_dt.strftime("%Y-%m-%d %H:%M:%S")
            ts_yest = (now_dt - timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S")

            seed_users = [
                (10000001, "Madina Aliyeva", "madina_a", "+998 90 555 44 33", ts_yest),
                (10000002, "Jasur Bekmurodov", "jasur_b", "+998 93 412 88 10", ts_yest),
                (10000003, "Dilnoza Nazarova", "dilnoza_n", "+998 97 701 22 09", ts_now),
                (10000004, "Sardor Rustamov", "sardor_r", "+998 99 845 11 76", ts_now),
            ]
            for u in seed_users:
                existing = await self.fetchone("SELECT id FROM users WHERE telegram_id = ?", (u[0],))
                if not existing:
                    await self.execute(
                        "INSERT INTO users (telegram_id, full_name, username, phone, created_at) VALUES (?, ?, ?, ?, ?)",
                        u,
                    )

            seed_appts = [
                # Completed (actual_revenue)
                ("AD-101", 10000001, "Madina Aliyeva", "+998 90 555 44 33", 4, 2, two_days_ago, "11:00", 1200000, 1200000, "completed", "", 1, ts_yest, ts_yest),
                ("AD-102", 10000002, "Jasur Bekmurodov", "+998 93 412 88 10", 3, 1, yesterday, "14:00", 400000, 450000, "completed", "Qo‘shimcha anesteziya", 1, ts_yest, ts_yest),
                ("AD-103", 10000004, "Sardor Rustamov", "+998 99 845 11 76", 2, 1, today, "09:30", 350000, 350000, "completed", "", 1, ts_now, ts_now),
                # Pending & Confirmed (expected_revenue)
                ("AD-104", 10000003, "Dilnoza Nazarova", "+998 97 701 22 09", 2, 1, today, "10:30", 350000, None, "pending", "", 0, ts_now, ts_now),
                ("AD-105", 10000001, "Madina Aliyeva", "+998 90 555 44 33", 1, 2, today, "12:30", 100000, None, "confirmed", "", 0, ts_now, ts_now),
                ("AD-106", 10000002, "Jasur Bekmurodov", "+998 93 412 88 10", 4, 1, tomorrow, "15:30", 1200000, None, "pending", "", 0, ts_now, ts_now),
            ]
            for a in seed_appts:
                await self.execute(
                    """
                    INSERT INTO appointments (
                        ticket_code, user_telegram_id, patient_name, phone,
                        service_id, doctor_id, date, time_slot,
                        expected_amount, actual_amount, status, notes,
                        reminder_sent, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    a,
                )

    async def upsert_user(
        self,
        telegram_id: int,
        full_name: str,
        username: Optional[str] = None,
        phone: Optional[str] = None,
        lang: Optional[str] = None,
    ) -> dict[str, Any]:
        existing = await self.fetchone("SELECT * FROM users WHERE telegram_id = ?", (telegram_id,))
        if existing:
            new_phone = phone if phone else existing.get("phone")
            new_username = username if username is not None else existing.get("username")
            # Keep user's saved language unless explicitly missing
            saved_lang = existing.get("lang") or (lang if lang in ("uz", "ru", "en") else "uz")
            await self.execute(
                "UPDATE users SET full_name = ?, username = ?, phone = ?, lang = ? WHERE telegram_id = ?",
                (full_name, new_username, new_phone, saved_lang, telegram_id),
            )
            return await self.fetchone("SELECT * FROM users WHERE telegram_id = ?", (telegram_id,))  # type: ignore
        now_s = now_tashkent_str()
        init_lang = lang if lang in ("uz", "ru", "en") else "uz"
        await self.execute(
            "INSERT INTO users (telegram_id, full_name, username, phone, lang, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (telegram_id, full_name, username, phone, init_lang, now_s),
        )
        return await self.fetchone("SELECT * FROM users WHERE telegram_id = ?", (telegram_id,))  # type: ignore

    async def get_user_lang(self, telegram_id: int) -> str:
        row = await self.fetchone("SELECT lang FROM users WHERE telegram_id = ?", (telegram_id,))
        val = (row or {}).get("lang")
        return val if val in ("uz", "ru", "en") else "uz"

    async def set_user_lang(self, telegram_id: int, lang: str) -> str:
        clean = lang if lang in ("uz", "ru", "en") else "uz"
        existing = await self.fetchone("SELECT id FROM users WHERE telegram_id = ?", (telegram_id,))
        if existing:
            await self.execute(
                "UPDATE users SET lang = ? WHERE telegram_id = ?",
                (clean, telegram_id),
            )
        else:
            await self.execute(
                "INSERT INTO users (telegram_id, full_name, username, phone, lang, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (telegram_id, "Guest", None, None, clean, now_tashkent_str()),
            )
        return clean

    async def get_next_ticket_code(self) -> str:
        row = await self.fetchone("SELECT MAX(id) AS max_id FROM appointments")
        max_id = int(row["max_id"]) if row and row["max_id"] is not None else 0
        return f"AD-{101 + max_id}"

    async def get_available_slots(self, doctor_id: int, date: str) -> dict[str, Any]:
        rows = await self.fetchall(
            """
            SELECT time_slot FROM appointments
            WHERE doctor_id = ? AND date = ? AND status IN ('pending', 'confirmed')
            """,
            (doctor_id, date),
        )
        booked = {r["time_slot"] for r in rows}

        blocked_rows = await self.fetchall(
            """
            SELECT time_slot, reason FROM blocked_slots
            WHERE doctor_id = ? AND date = ?
            """,
            (doctor_id, date),
        )
        day_blocked = False
        day_block_reason = ""
        blocked_times: dict[str, str] = {}
        for br in blocked_rows:
            ts = br.get("time_slot")
            if not ts:
                day_blocked = True
                day_block_reason = br.get("reason") or "Shifokor shu kuni qabul qilmaydi"
            else:
                blocked_times[ts] = br.get("reason") or "Band qilingan"

        now_dt = datetime.now(TASHKENT_TZ)
        today_s = now_dt.strftime("%Y-%m-%d")

        slots = []
        for slot in DEFAULT_TIME_SLOTS:
            is_booked = slot in booked
            is_blocked = day_blocked or (slot in blocked_times)
            is_past = False
            if date == today_s:
                sh, sm = map(int, slot.split(":"))
                slot_dt = now_dt.replace(hour=sh, minute=sm, second=0, microsecond=0)
                if slot_dt <= now_dt:
                    is_past = True
            elif date < today_s:
                is_past = True

            if is_booked:
                reason = "booked"
                block_reason = ""
            elif day_blocked:
                reason = "blocked_day"
                block_reason = day_block_reason
            elif slot in blocked_times:
                reason = "blocked"
                block_reason = blocked_times[slot]
            elif is_past:
                reason = "past"
                block_reason = ""
            else:
                reason = "free"
                block_reason = ""

            slots.append(
                {
                    "time": slot,
                    "available": (not is_booked) and (not is_blocked) and (not is_past),
                    "reason": reason,
                    "block_reason": block_reason,
                }
            )
        return {
            "slots": slots,
            "day_blocked": day_blocked,
            "block_reason": day_block_reason,
        }


db = Database()
