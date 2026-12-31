// Local calendar dates as "YYYY-MM-DD" strings. Never UTC.
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const pad = n => String(n).padStart(2, '0');
export const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d); };
export const isDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
export const today = () => fmt(new Date());
export const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return fmt(d); };
// whole days from a to b (rounding absorbs daylight-saving shifts)
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const monday = k => addDays(k, -((parse(k).getDay() + 6) % 7));

export const weekday = k => WEEKDAYS[parse(k).getDay()];
export const dayMonth = k => `${parse(k).getDate()} ${MONTHS[parse(k).getMonth()]}`;
export const dayMon = k => `${parse(k).getDate()} ${MONTHS[parse(k).getMonth()].slice(0, 3)}`;
