import { Link } from 'react-router-dom';

interface BrandGlyphProps {
  size?: number;
}

export function BrandGlyph({ size = 38 }: BrandGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="brand-glyph"
    >
      <rect width="40" height="40" rx="12" fill="#14181B" />
      <path
        d="M10.5 13H26.5L12.5 27H28"
        stroke="#F7F6F2"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30.5" cy="13" r="2.5" fill="#C9F24B" />
      <path d="M10.5 21.5V22.5" stroke="#C9F24B" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

interface BrandLockupProps {
  compact?: boolean;
  to?: string;
  showSub?: boolean;
}

export function BrandLockup({ compact = false, to = '/', showSub = true }: BrandLockupProps) {
  return (
    <Link to={to} className={`brand-lockup ${compact ? 'brand-lockup--compact' : ''}`} aria-label="纵横驰骋 · 西北旺会员后台 首页">
      <BrandGlyph size={compact ? 34 : 40} />
      <span className="brand-lockup__text">
        <span className="brand-lockup__name">纵横驰骋</span>
        {!compact && showSub ? (
          <span className="brand-lockup__sub mono">ZONGHENG AUTO · XIBEIWANG</span>
        ) : null}
      </span>
    </Link>
  );
}
