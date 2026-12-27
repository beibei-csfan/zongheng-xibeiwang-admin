import { useId } from 'react';
import { clampPercent } from '../../utils/format';

interface SparkPoint {
  label: string;
  value: number;
  isToday?: boolean;
}

function smoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  const first = points[0];
  if (!first) return '';
  if (points.length === 1) return `M ${first.x} ${first.y}`;
  let path = `M ${first.x} ${first.y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    if (!p0 || !p1 || !p2 || !p3) continue;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

export function AreaSparkline({ data, ariaLabel }: { data: SparkPoint[]; ariaLabel: string }) {
  const rawId = useId();
  const gradientId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const W = 360;
  const H = 112;
  const left = 6;
  const right = 8;
  const top = 16;
  const bottom = 12;
  const maxValue = Math.max(...data.map((point) => point.value), 1000);
  const ceiling = Math.max(2000, Math.ceil((maxValue * 1.18) / 1000) * 1000);
  const usableW = W - left - right;
  const usableH = H - top - bottom;
  const points = data.map((point, index) => ({
    x: data.length <= 1 ? W / 2 : left + (index / (data.length - 1)) * usableW,
    y: top + usableH - (Math.min(point.value, ceiling) / ceiling) * usableH,
  }));
  const linePath = smoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath =
    first && last
      ? `${linePath} L ${last.x.toFixed(2)} ${(H - bottom).toFixed(2)} L ${first.x.toFixed(2)} ${(H - bottom).toFixed(2)} Z`
      : '';
  const lastValue = data[data.length - 1]?.value ?? 0;

  return (
    <div className="sparkline-wrap">
      <svg
        className="sparkline"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${ariaLabel}，今日 ${lastValue.toLocaleString('zh-CN')} 元`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--volt)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--volt)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line className="sparkline__grid" x1={left} x2={W - right} y1={top + usableH * 0.28} y2={top + usableH * 0.28} />
        <line className="sparkline__grid" x1={left} x2={W - right} y1={top + usableH * 0.64} y2={top + usableH * 0.64} />
        <line className="sparkline__base" x1={left} x2={W - right} y1={H - bottom} y2={H - bottom} />
        {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}
        <path d={linePath} className="sparkline__line" />
        {points.map((point, index) => {
          const item = data[index];
          if (!item) return null;
          if (item.isToday) {
            return (
              <g key={item.label}>
                <circle cx={point.x} cy={point.y} r="8" className="sparkline__halo" />
                <circle cx={point.x} cy={point.y} r="4" className="sparkline__dot" />
              </g>
            );
          }
          return <circle key={`${item.label}-${index}`} cx={point.x} cy={point.y} r="2.2" className="sparkline__point" />;
        })}
      </svg>
      <div className="sparkline-labels" aria-hidden="true">
        {data.map((point, index) => (
          <span key={`${point.label}-${index}`} className={point.isToday ? 'is-today' : ''}>
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface DonutSlice {
  label: string;
  color: string;
  count: number;
  pct: number;
}

export function DonutChart({
  data,
  centerValue,
  centerLabel,
}: {
  data: DonutSlice[];
  centerValue: string;
  centerLabel: string;
}) {
  const size = 160;
  const center = size / 2;
  const radius = 62;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;
  const total = data.reduce((sum, item) => sum + item.pct, 0) || 1;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`车型结构：${data.map((item) => `${item.label} ${item.count} 台`).join('，')}`}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--line)" strokeWidth={strokeWidth} />
        {data.map((item) => {
          const fraction = item.pct / total;
          const segment = fraction * circumference;
          const dash = Math.max(segment - 3.5, 0);
          const offset = -accumulated;
          accumulated += segment;
          return (
            <circle
              key={item.label}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={offset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${center} ${center})`}
              className="donut__segment"
            />
          );
        })}
      </svg>
      <div className="donut__center">
        <strong className="num">{centerValue}</strong>
        <span>{centerLabel}</span>
      </div>
    </div>
  );
}

export function SohRing({
  value,
  level = 'ok',
  size = 118,
  label = '电池健康',
}: {
  value: number;
  level?: 'ok' | 'warn' | 'danger';
  size?: number;
  label?: string;
}) {
  const stroke = 9;
  const radius = (size - stroke) / 2 - 4;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const safe = clampPercent(value);
  const dash = (safe / 100) * circumference;
  return (
    <div className={`soh-ring soh-ring--${level}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label} ${value.toFixed(1)}%`}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeDasharray={`${dash} ${circumference - dash}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
          className="soh-ring__progress"
        />
      </svg>
      <div className="soh-ring__center">
        <strong className="num">{value.toFixed(1)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'ink',
  label,
}: {
  value: number;
  tone?: 'ink' | 'volt' | 'green' | 'amber' | 'red';
  label?: string;
}) {
  const safe = clampPercent(value);
  return (
    <div
      className={`progress progress--${tone}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label ?? '进度'}
    >
      <span className="progress__fill" style={{ width: `${safe}%` }} />
    </div>
  );
}
