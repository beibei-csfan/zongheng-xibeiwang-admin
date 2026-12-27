export function formatMoney(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `¥${safe.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatNumber(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatWan(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (Math.abs(safe) >= 10000) {
    const wan = safe / 10000;
    return `¥${wan.toFixed(wan >= 10 ? 1 : 2)} 万`;
  }
  return formatMoney(Math.round(safe));
}

export function formatSignedMoney(value: number): string {
  const prefix = value >= 0 ? '+' : '-';
  return `${prefix}${formatMoney(Math.abs(value))}`;
}

export function formatPercent(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/** Compact monogram for avatars: last two characters for 3+ char Chinese names. */
export function monogram(name: string): string {
  const clean = name.trim();
  if (!clean) return '客';
  return clean.length > 2 ? clean.slice(-2) : clean;
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

export function formatMileage(km: number): string {
  return `${formatNumber(Math.round(km))} km`;
}

export function formatPlate(plate: string): string {
  return plate.trim().toUpperCase();
}

export function discountRate(original: number, price: number): number {
  if (original <= 0 || price >= original) return 0;
  return Math.round((1 - price / original) * 100);
}
