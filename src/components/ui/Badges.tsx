import type { CSSProperties } from 'react';
import { BRANDS, TIERS, type Tone } from '../../config/domainMeta';
import type { Brand, MemberTier } from '../../types/domain';

function cssVars(vars: Record<string, string>): CSSProperties {
  return vars as CSSProperties;
}

export function BrandTag({ brand, compact = false }: { brand: Brand; compact?: boolean }) {
  const meta = BRANDS[brand];
  return (
    <span
      className={`brand-tag ${compact ? 'brand-tag--compact' : ''}`}
      style={cssVars({ '--brand-color': meta.color, '--brand-tint': meta.tint })}
    >
      <span className="brand-tag__short mono">{meta.short}</span>
      {!compact ? <span className="brand-tag__label">{meta.label}</span> : null}
    </span>
  );
}

export function TierBadge({ tier, soft = false }: { tier: MemberTier; soft?: boolean }) {
  const meta = TIERS[tier];
  return (
    <span
      className={`tier-badge ${soft ? 'tier-badge--soft' : ''}`}
      style={cssVars({ '--tier-accent': meta.accent, '--tier-soft': meta.soft })}
    >
      <span className="tier-badge__dot" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

interface StatusChipProps {
  label: string;
  tone: Tone;
  dot?: boolean;
  pulse?: boolean;
  en?: string;
}

export function StatusChip({ label, tone, dot = true, pulse = false, en }: StatusChipProps) {
  return (
    <span className={`status-chip tone--${tone}`}>
      {dot ? <span className={`status-chip__dot ${pulse ? 'is-pulsing' : ''}`} aria-hidden="true" /> : null}
      {label}
      {en ? <span className="status-chip__en mono">{en}</span> : null}
    </span>
  );
}

export function ToneDot({ tone, pulse = false }: { tone: Tone; pulse?: boolean }) {
  return <span className={`tone-dot tone--${tone} ${pulse ? 'is-pulsing' : ''}`} aria-hidden="true" />;
}
