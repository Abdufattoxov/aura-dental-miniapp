from io import BytesIO
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

STATUS_LABELS = {
    "uz": {
        "pending": "Yangi",
        "confirmed": "Tasdiqlangan",
        "completed": "Yakunlangan (Keldi)",
        "cancelled": "Bekor qilingan",
    },
    "ru": {
        "pending": "Новая",
        "confirmed": "Подтверждена",
        "completed": "Завершена (Пришёл)",
        "cancelled": "Отменена",
    },
    "en": {
        "pending": "New",
        "confirmed": "Confirmed",
        "completed": "Completed",
        "cancelled": "Cancelled",
    },
}

EXCEL_TEXT = {
    "uz": {
        "s1_title": "Qabullar va tushum",
        "s1_header": "Aura Dental — Qabullar va Tushum Hisoboti",
        "h1": [
            "Chipta №",
            "Bemor ismi",
            "Telefon",
            "Xizmat",
            "Shifokor",
            "Sana",
            "Vaqt",
            "Holat",
            "Kutilayotgan summa (so‘m)",
            "Haqiqiy tushum (so‘m)",
            "Yaratilgan vaqt",
        ],
        "sum_expected": "Kutilayotgan tushum:",
        "sum_actual": "Haqiqiy tushum:",
        "s2_title": "Obunachilar (CRM)",
        "s2_header": "Aura Dental — Obunachilar va Mijozlar Bazasi (CRM)",
        "h2": [
            "Telegram ID",
            "Ism / Familiya",
            "Username",
            "Telefon raqami",
            "Tashriflar soni",
            "Jami to‘langan (so‘m)",
            "Qo‘shilgan sana",
        ],
    },
    "ru": {
        "s1_title": "Записи и выручка",
        "s1_header": "Aura Dental — Отчёт по записям и выручке",
        "h1": [
            "Талон №",
            "Пациент",
            "Телефон",
            "Услуга",
            "Врач",
            "Дата",
            "Время",
            "Статус",
            "Ожидаемая сумма (сум)",
            "Факт. выручка (сум)",
            "Дата создания",
        ],
        "sum_expected": "Ожидаемая выручка:",
        "sum_actual": "Фактическая выручка:",
        "s2_title": "Подписчики (CRM)",
        "s2_header": "Aura Dental — База подписчиков и клиентов (CRM)",
        "h2": [
            "Telegram ID",
            "Имя / Фамилия",
            "Username",
            "Телефон",
            "Кол-во визитов",
            "Всего оплачено (сум)",
            "Дата регистрации",
        ],
    },
    "en": {
        "s1_title": "Appointments & Revenue",
        "s1_header": "Aura Dental — Appointments & Revenue Report",
        "h1": [
            "Ticket №",
            "Patient Name",
            "Phone",
            "Service",
            "Doctor",
            "Date",
            "Time",
            "Status",
            "Expected Amount (UZS)",
            "Actual Revenue (UZS)",
            "Created At",
        ],
        "sum_expected": "Expected Revenue:",
        "sum_actual": "Actual Revenue:",
        "s2_title": "Subscribers (CRM)",
        "s2_header": "Aura Dental — Subscribers & Clients Database (CRM)",
        "h2": [
            "Telegram ID",
            "Full Name",
            "Username",
            "Phone",
            "Visits Count",
            "Total Paid (UZS)",
            "Joined At",
        ],
    },
}


def build_excel_report(
    appointments: list[dict[str, Any]],
    clients: list[dict[str, Any]],
    expected_revenue: int,
    actual_revenue: int,
    lang: str = "uz",
) -> BytesIO:
    code = lang if lang in ("uz", "ru", "en") else "uz"
    txt = EXCEL_TEXT[code]
    status_map = STATUS_LABELS[code]

    wb = Workbook()

    emerald_fill = PatternFill(start_color="0F4C5C", end_color="0F4C5C", fill_type="solid")
    mint_fill = PatternFill(start_color="ECFDF9", end_color="ECFDF9", fill_type="solid")
    zebra_fill = PatternFill(start_color="F7F8FA", end_color="F7F8FA", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    title_font = Font(name="Calibri", size=14, bold=True, color="0F4C5C")
    bold_font = Font(name="Calibri", size=11, bold=True, color="111827")
    thin_border = Border(
        left=Side(style="thin", color="E2E8F0"),
        right=Side(style="thin", color="E2E8F0"),
        top=Side(style="thin", color="E2E8F0"),
        bottom=Side(style="thin", color="E2E8F0"),
    )

    # ===== SHEET 1 =====
    ws1 = wb.active
    ws1.title = txt["s1_title"]

    ws1.merge_cells("A1:K1")
    ws1["A1"] = txt["s1_header"]
    ws1["A1"].font = title_font
    ws1["A1"].alignment = Alignment(horizontal="left", vertical="center")
    ws1.row_dimensions[1].height = 28

    headers1 = txt["h1"]
    ws1.append(headers1)
    header_row = 2
    ws1.row_dimensions[header_row].height = 24
    for col_idx in range(1, len(headers1) + 1):
        cell = ws1.cell(row=header_row, column=col_idx)
        cell.fill = emerald_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = thin_border

    for idx, a in enumerate(appointments, start=1):
        row_data = [
            a.get("ticket_code", ""),
            a.get("patient_name", ""),
            a.get("phone", ""),
            a.get("service_name", ""),
            a.get("doctor_name", ""),
            a.get("date", ""),
            a.get("time_slot", ""),
            status_map.get(a.get("status", ""), a.get("status", "")),
            int(a.get("expected_amount") or 0),
            int(a.get("actual_amount") or 0) if a.get("status") == "completed" else 0,
            a.get("created_at", ""),
        ]
        ws1.append(row_data)
        r_num = header_row + idx
        for c_num in range(1, len(headers1) + 1):
            cell = ws1.cell(row=r_num, column=c_num)
            cell.border = thin_border
            if idx % 2 == 0:
                cell.fill = zebra_fill
            if c_num in (9, 10):
                cell.number_format = "#,##0"
                cell.alignment = Alignment(horizontal="right", vertical="center")
            elif c_num in (1, 6, 7, 8):
                cell.alignment = Alignment(horizontal="center", vertical="center")

    summary_start = header_row + len(appointments) + 2
    ws1.cell(row=summary_start, column=8, value=txt["sum_expected"]).font = bold_font
    c_exp = ws1.cell(row=summary_start, column=9, value=int(expected_revenue))
    c_exp.font = bold_font
    c_exp.fill = mint_fill
    c_exp.number_format = "#,##0"

    ws1.cell(row=summary_start + 1, column=8, value=txt["sum_actual"]).font = bold_font
    c_act = ws1.cell(row=summary_start + 1, column=10, value=int(actual_revenue))
    c_act.font = bold_font
    c_act.fill = mint_fill
    c_act.number_format = "#,##0"

    widths1 = [13, 24, 19, 28, 22, 13, 9, 20, 22, 22, 20]
    for i, w in enumerate(widths1, start=1):
        ws1.column_dimensions[get_column_letter(i)].width = w

    # ===== SHEET 2 =====
    ws2 = wb.create_sheet(title=txt["s2_title"])

    ws2.merge_cells("A1:G1")
    ws2["A1"] = txt["s2_header"]
    ws2["A1"].font = title_font
    ws2["A1"].alignment = Alignment(horizontal="left", vertical="center")
    ws2.row_dimensions[1].height = 28

    headers2 = txt["h2"]
    ws2.append(headers2)
    ws2.row_dimensions[2].height = 24
    for col_idx in range(1, len(headers2) + 1):
        cell = ws2.cell(row=2, column=col_idx)
        cell.fill = emerald_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border

    for idx, c in enumerate(clients, start=1):
        username = f"@{c['username']}" if c.get("username") else "—"
        row_data = [
            c.get("telegram_id") or "—",
            c.get("full_name", ""),
            username,
            c.get("phone") or "—",
            int(c.get("visits_count") or 0),
            int(c.get("total_spent") or 0),
            c.get("created_at", ""),
        ]
        ws2.append(row_data)
        r_num = 2 + idx
        for c_num in range(1, len(headers2) + 1):
            cell = ws2.cell(row=r_num, column=c_num)
            cell.border = thin_border
            if idx % 2 == 0:
                cell.fill = zebra_fill
            if c_num == 6:
                cell.number_format = "#,##0"
                cell.alignment = Alignment(horizontal="right", vertical="center")
            elif c_num in (1, 5):
                cell.alignment = Alignment(horizontal="center", vertical="center")

    widths2 = [16, 26, 20, 20, 16, 22, 20]
    for i, w in enumerate(widths2, start=1):
        ws2.column_dimensions[get_column_letter(i)].width = w

    stream = BytesIO()
    wb.save(stream)
    stream.seek(0)
    return stream
