# Aura Dental — Telegram Mini App & Bot

**Aura Dental** stomatologiya klinikasi uchun to‘liq funksional **Telegram Mini App (React + Vite + Tailwind CSS + Lucide React)** va **Backend + Telegram Bot (Python 3 + aiogram 3 + FastAPI)** tizimi.

Dizayn: `stitch_aura_dental_mini_app_ui/aura_dental_design_system.md` (*Clean Clinical Luxury* — `#F7F8FA` alabaster, `#FFFFFF` kartalar, `#0F4C5C` Deep Emerald Teal, `#14B8A6` Soft Mint).

---

## Loyiha tuzilishi

```text
├── bot/                              # Python 3 + aiogram 3 + FastAPI + Dual-DB
│   ├── main.py                       # REST API + Bot polling + APScheduler (2 soat oldin eslatma, UTC+5)
│   ├── config.py                     # .env sozlamalari va klinika ma’lumotlari
│   ├── database.py                   # Dual-DB: PostgreSQL (asyncpg) / SQLite (aiosqlite)
│   ├── bot_handlers.py               # /start, /admin, bildirishnomalar, eslatmalar
│   ├── excel_export.py               # 2 sahifali Excel (.xlsx) eksport
│   ├── api_models.py                 # Pydantic v2 sxemalar
│   └── requirements.txt
├── frontend/                         # React + Vite + Tailwind CSS + Lucide React
│   ├── public/images/                # Shifokor rasmlari (image_1.png, image_2.png)
│   └── src/
│       ├── pages/                    # Mijoz (5 ekran) + Admin (4 ekran)
│       ├── components/               # BottomNav, TicketCard, Toast
│       └── lib/                      # Telegram WebApp SDK, API client, format
├── stitch_aura_dental_mini_app_ui/   # Asl dizayn fayllari (tegilsin emas)
├── .env.example
└── .gitignore
```

---

## Asosiy imkoniyatlar

- **Mijoz oqimi (100% o‘zbek tilida):**
  1. `Bosh sahifa` — klinika ma’lumotlari, ish vaqti, xarita havolasi, tezkor qabul va ommabop xizmatlar.
  2. `Xizmatlar` — toifalar bo‘yicha filtr (`Barchasi`, `Davolash`, `Estetika`, `Implant`) va 1 bosishda tanlash.
  3. `Shifokor va vaqt` — shifokor kartalari, 7 kunlik sana lentasi va backenddan keladigan **real bo‘sh soatlar**.
  4. `Tasdiqlash va chipta` — avtomatik ism, `+998` telefon maskasi, raqamli chipta (`№ AD-101`).
  5. `Qabullarim` — mijozning barcha qabullari va kamida **2 soat oldin** bekor qilish imkoniyati.
- **Admin panel (`ADMIN_IDS` uchun):**
  1. `Statistika` — Haqiqiy tushum (`completed`), Kutilayotgan tushum (`pending` + `confirmed`), Obunachilar (bugun/jami), Bugungi qabullar va 7 kunlik tushum grafigi.
  2. `Qabullar` — `Yangi`, `Tasdiqlangan`, `Yakunlangan` filtrlari; `Tasdiqlash`, `✓ Keldi` (haqiqiy to‘langan summani tahrirlash oynasi bilan), `Bekor` (band soat avtomatik bo‘shaydi).
  3. `Mijozlar` — jonli qidiruv, tashriflar soni, jami summa va 1 bosishda **2 sahifali Excel (`.xlsx`)** eksport.
  4. `Sozlamalar` — xizmat/shifokor qo‘shish va narxlarni tahrirlash.
- **Xavfsizlik va ishonchlilik:**
  - Startup’da avtomatik `delete_webhook(drop_pending_updates=True)` va `delete_my_commands()`.
  - **Double-Booking himoyasi:** `(doctor_id, date, time_slot)` bo‘yicha faol qabullar uchun qat’iy `UNIQUE INDEX` (409 Conflict).
  - Tokenlar kodda saqlanmaydi — faqat `.env` / environment o‘zgaruvchilari orqali o‘qiladi.

---

## Lokal ishga tushirish

### 1. `.env` faylini sozlash
```bash
copy .env.example .env
```
`.env` faylida `BOT_TOKEN` va `ADMIN_IDS` qiymatlarini kiriting. `DATABASE_URL` bo‘sh qoldirilsa avtomatik lokal `SQLite` (`bot/aura_dental.db`) ishlaydi.

### 2. Backend & Telegram Bot
```bash
cd bot
pip install -r requirements.txt
python main.py
```
API manzili: `http://localhost:8000` (`GET /health` -> `200 OK`).

### 3. Frontend (Mini App)
```bash
cd frontend
npm install
npm run dev
```
Mini App manzili: `http://localhost:5173` (DEV rejimida yuqori o‘ng burchakda `Mijoz / Admin` almashtirgichi mavjud).

---

## Deploy (Render + Vercel)

### Backend — Render (Web Service)
1. GitHub repozitoriyni Render’ga ulang.
2. **Root Directory:** `bot`
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. **Environment Variables:**
   - `BOT_TOKEN` — Telegram bot tokeni
   - `ADMIN_IDS` — Admin Telegram IDlari (vergul bilan)
   - `DATABASE_URL` — PostgreSQL connection string (`postgresql://...`)
   - `WEBAPP_URL` — Vercel’dagi HTTPS manzil (`https://aura-dental.vercel.app`)
   - `ENABLE_BOT_POLLING` — `true`
   - `ALLOW_DEV_ADMIN_SWITCH` — `false`
   - `CORS_ORIGINS` — `*` (yoki Vercel domeningiz)
6. **Health Check Path:** `/health`

### Frontend — Vercel
1. GitHub repozitoriyni Vercel’ga ulang.
2. **Root Directory:** `frontend`
3. **Framework Preset:** `Vite`
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`
6. **Environment Variables:**
   - `VITE_API_URL` — Render backend HTTPS manzili (`https://your-service.onrender.com`)
7. Deploy bo‘lgach, Vercel HTTPS manzilini Render’dagi `WEBAPP_URL` ga qo‘ying va backend’ni qayta ishga tushiring. Bot avtomatik ravishda **`🦷 Qabulga yozilish`** menyu tugmasini o‘rnatadi!
