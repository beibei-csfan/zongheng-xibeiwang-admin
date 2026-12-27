import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SectionHeadProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  link?: { to: string; label: string };
  action?: ReactNode;
  headingLevel?: 'h1' | 'h2' | 'h3';
}

export function SectionHead({
  kicker,
  title,
  subtitle,
  link,
  action,
  headingLevel = 'h2',
}: SectionHeadProps) {
  const Heading = headingLevel;
  return (
    <div className="section-head">
      <div className="section-head__main">
        {kicker ? <span className="section-head__kicker mono">{kicker}</span> : null}
        <Heading className="section-head__title">{title}</Heading>
        {subtitle ? <p className="section-head__sub">{subtitle}</p> : null}
      </div>
      {link || action ? (
        <div className="section-head__side">
          {link ? (
            <Link to={link.to} className="text-link">
              {link.label}
              <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
