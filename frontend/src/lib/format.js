export function formatPrice(amount) {
  const num = Number(amount || 0);
  return `${Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so‘m`;
}

export function formatShortMillions(amount) {
  const num = Number(amount || 0);
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')} mln so‘m`;
  }
  return formatPrice(num);
}

const WEEKDAYS_UZ = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];
const MONTHS_UZ = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];
const MONTHS_TITLE_UZ = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

export function getNext7Days() {
  const now = new Date();
  // Tashkent UTC+5 shift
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
      dayShort: WEEKDAYS_UZ[d.getDay()],
      dayNum: d.getDate(),
      monthName: MONTHS_TITLE_UZ[d.getMonth()],
      label: `${d.getDate()}-${MONTHS_UZ[d.getMonth()]}`,
    });
  }
  return days;
}

export function formatUzDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${day}-${MONTHS_UZ[monthIdx] || ''}`;
}

export function formatPhoneMask(raw) {
  const digits = raw.replace(/\D/g, '');
  let body = digits;
  if (body.startsWith('998')) {
    body = body.slice(3);
  }
  body = body.slice(0, 9);
  const p1 = body.slice(0, 2);
  const p2 = body.slice(2, 5);
  const p3 = body.slice(5, 7);
  const p4 = body.slice(7, 9);
  let out = '+998';
  if (p1) out += ` ${p1}`;
  if (p2) out += ` ${p2}`;
  if (p3) out += ` ${p3}`;
  if (p4) out += ` ${p4}`;
  return out;
}

export function getInitials(name) {
  if (!name) return 'AD';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function canCancelAppointment(isoDate, timeSlot) {
  if (!isoDate || !timeSlot) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = timeSlot.split(':').map(Number);
  // Compare against UTC+5
  const apptUtcMs = Date.UTC(y, m - 1, d, hh - 5, mm, 0);
  return apptUtcMs - Date.now() >= 2 * 3600 * 1000;
}
