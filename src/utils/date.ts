const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar day key, e.g. 2026-12-27. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function dayKeyOffset(base: Date, days: number): string {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return dayKey(next);
}

/** ISO timestamp for a local day offset + local clock time. */
export function isoAt(base: Date, daysOffset: number, hour: number, minute = 0): string {
  const next = new Date(base);
  next.setDate(next.getDate() + daysOffset);
  next.setHours(hour, minute, 0, 0);
  return next.toISOString();
}

/** ISO timestamp for a local calendar day key + HH:mm. */
export function isoFromDayTime(dateKey: string, time: string, base?: Date): string {
  const [yearRaw, monthRaw, dayRaw] = dateKey.split('-');
  const [hourRaw, minuteRaw] = time.split(':');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute)
  ) {
    return (base ?? new Date()).toISOString();
  }
  return new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();
}

export function addMinutes(iso: string, minutes: number): string {
  const date = new Date(iso);
  date.setMinutes(date.getMinutes() + minutes);
  return date.toISOString();
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function isSameDay(iso: string, date: Date): boolean {
  return dayKey(new Date(iso)) === dayKey(date);
}

export function daysBetweenKeys(fromKey: string, toKey: string): number {
  const from = new Date(`${fromKey}T00:00:00`);
  const to = new Date(`${toKey}T00:00:00`);
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

export function weekdayCN(date: Date): string {
  return WEEKDAYS[date.getDay()] ?? '';
}

export function formatDateFullCN(date: Date): string {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${weekdayCN(date)}`;
}

export function formatMonthDayCN(date: Date): string {
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatMonthDayTime(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}月${date.getDate()}日 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatRelativeDay(dateOrKey: string, now: Date): string {
  const key = dateOrKey.includes('T') ? dayKey(new Date(dateOrKey)) : dateOrKey;
  const diff = daysBetweenKeys(dayKey(now), key);
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === -1) return '昨天';
  const date = new Date(`${key}T00:00:00`);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatDateKeyShort(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function weekdayFromDayKey(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return weekdayCN(date);
}

export function greetingForHour(hour: number): string {
  if (hour < 6) return '夜深了';
  if (hour < 9) return '早上好';
  if (hour < 12) return '上午好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

/** mm:ss countdown style for SLA display (non-negative). */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} 小时` : `${hours} 小时 ${rest} 分钟`;
}
