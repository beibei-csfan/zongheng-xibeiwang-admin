const PHONE_RE = /^1[3-9]\d{9}$/;
const PROVINCE = '京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼';
const PLATE_RE = new RegExp(`^[${PROVINCE}][A-Z][A-Z0-9]{5,6}$`);
const VIN_RE = /^[A-HJ-NPR-Z0-9]{17}$/;

export function isPhone(value: string): boolean {
  return PHONE_RE.test(value.replace(/\s+/g, ''));
}

export function validatePhone(value: string): string | null {
  const clean = value.replace(/\s+/g, '');
  if (!clean) return '请输入手机号';
  if (!PHONE_RE.test(clean)) return '请输入正确的 11 位手机号';
  return null;
}

export function normalizePlate(raw: string): string {
  const compact = raw.toUpperCase().replace(/[\s·.\-]/g, '');
  if (PLATE_RE.test(compact)) {
    // 新能源绿牌 8 位（如 京AD·58217），普通蓝牌 7 位（如 京A·8K3D2）。
    const splitAt = compact.length === 8 ? 3 : 2;
    return `${compact.slice(0, splitAt)}·${compact.slice(splitAt)}`;
  }
  return raw.trim().toUpperCase();
}

export function validatePlate(value: string): string | null {
  const compact = value.toUpperCase().replace(/[\s·.\-]/g, '');
  if (!compact) return '请输入车牌号';
  if (!PLATE_RE.test(compact)) return '车牌格式有误，如 京AD·58217 或 京A·8K3D2';
  return null;
}

export function normalizeVin(raw: string): string {
  return raw.trim().toUpperCase();
}

export function validateVin(value: string, required = false): string | null {
  const clean = normalizeVin(value);
  if (!clean) return required ? '请输入车架号 VIN' : null;
  if (clean.length !== 17) return 'VIN 应为 17 位字母数字';
  if (!VIN_RE.test(clean)) return 'VIN 不含 I / O / Q，请核对';
  return null;
}

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const item of raw.split(/[,，、\s]+/)) {
    const tag = item.trim();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags.slice(0, 6);
}

export function parseLines(raw: string): string[] {
  return raw
    .split(/\n+/)
    .map((line) => line.replace(/^[-•·\d.、)\s]+/, '').trim())
    .filter(Boolean);
}

export function validatePositiveNumber(
  value: number,
  label: string,
  options: { min?: number; max?: number; integer?: boolean } = {},
): string | null {
  if (!Number.isFinite(value)) return `请输入${label}`;
  if (options.min !== undefined && value < options.min) return `${label}不能低于 ${options.min}`;
  if (options.max !== undefined && value > options.max) return `${label}不能高于 ${options.max}`;
  if (options.integer && !Number.isInteger(value)) return `${label}需为整数`;
  return null;
}

export function validateRequired(value: string, label: string): string | null {
  return value.trim() ? null : `请输入${label}`;
}

export function buildTirePressure(value: string): [number, number, number, number] {
  const parts = value
    .split(/[\/,，\s]+/)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item) && item > 0);
  const fallback = parts[0] ?? 2.9;
  return [parts[0] ?? fallback, parts[1] ?? fallback, parts[2] ?? fallback, parts[3] ?? fallback];
}
