import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { TeslaFleetRow } from '../../store/selectors';
import { getTeslaAlerts, getTeslaStatus } from '../../utils/tesla';
import { formatMileage, monogram } from '../../utils/format';
import { StatusChip } from '../ui/Badges';
import { SohRing } from '../charts/Charts';

export function TeslaCarSilhouette({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`tesla-car ${className}`}
      viewBox="0 0 440 156"
      fill="none"
      aria-hidden="true"
    >
      <line x1="10" y1="140" x2="430" y2="140" className="tesla-car__road" />
      <line x1="24" y1="140" x2="76" y2="140" className="tesla-car__dash" />
      <line x1="112" y1="140" x2="180" y2="140" className="tesla-car__dash" />
      <line x1="220" y1="140" x2="300" y2="140" className="tesla-car__dash" />
      <line x1="338" y1="140" x2="410" y2="140" className="tesla-car__dash" />
      <path
        className="tesla-car__body"
        d="M42 109 C46 98 60 91 80 87 L120 78 C136 60 158 43 188 36 C220 29 254 32 280 44 L318 64 C342 68 366 76 386 88 C398 95 404 103 401 110 L388 116 L62 116 C46 116 38 115 42 109 Z"
      />
      <path
        className="tesla-car__glass"
        d="M134 76 C148 59 166 47 190 42 C214 37 240 39 262 48 L290 64 L170 77 Z"
      />
      <path className="tesla-car__line" d="M150 84 L324 84" />
      <path className="tesla-car__line" d="M212 86 L212 110" />
      <path className="tesla-car__line" d="M276 86 L280 110" />
      <path className="tesla-car__light" d="M64 94 L94 89" />
      <path className="tesla-car__light" d="M358 85 L392 94" />
      <circle cx="120" cy="111" r="23" className="tesla-car__wheel" />
      <circle cx="120" cy="111" r="11" className="tesla-car__rim" />
      <circle cx="326" cy="111" r="23" className="tesla-car__wheel" />
      <circle cx="326" cy="111" r="11" className="tesla-car__rim" />
    </svg>
  );
}

export function TeslaMiniCard({ row }: { row: TeslaFleetRow }) {
  const { vehicle, member, status } = row;
  const health = vehicle.tesla;
  if (!health) return null;
  const alerts = getTeslaAlerts(vehicle);
  const topAlert = alerts[0];
  const tone = status.level === 'critical' ? 'red' : status.level === 'attention' ? 'amber' : 'green';
  const ringLevel = status.level === 'critical' ? 'danger' : status.level === 'attention' ? 'warn' : 'ok';
  const avgTire = health.tirePressure.reduce((sum, value) => sum + value, 0) / health.tirePressure.length;
  return (
    <Link to={`/members/${member.id}`} className="tesla-mini" aria-label={`查看 ${member.name} 的特斯拉档案`}>
      <div className="tesla-mini__top">
        <span className="tesla-mini__member">
          <span className="avatar avatar--xs avatar--ink">{monogram(member.name)}</span>
          <span>
            <strong>{member.name}</strong>
            <span className="tesla-mini__plate mono">{vehicle.plate}</span>
          </span>
        </span>
        <StatusChip label={status.label} tone={tone} />
      </div>
      <div className="tesla-mini__model">{vehicle.model}</div>
      <div className="tesla-mini__body">
        <SohRing value={health.batterySoh} level={ringLevel} size={68} label="SOH" />
        <div className="tesla-mini__stats">
          <div>
            <span>表显满电</span>
            <strong className="num">{health.rangeKm} km</strong>
          </div>
          <div>
            <span>四轮胎压</span>
            <strong className="num">{avgTire.toFixed(1)} bar</strong>
          </div>
          <div>
            <span>单体压差</span>
            <strong className={`num ${health.cellDeltaMv > 30 ? 'is-danger' : ''}`}>{health.cellDeltaMv} mV</strong>
          </div>
          <div>
            <span>行驶里程</span>
            <strong className="num">{formatMileage(vehicle.mileage)}</strong>
          </div>
        </div>
      </div>
      <div className="tesla-mini__foot">
        <span className={`tesla-mini__alert ${topAlert?.level === 'danger' ? 'is-danger' : topAlert ? 'is-warn' : 'is-ok'}`}>
          {topAlert ? topAlert.title : '六维数据均在健康区间'}
        </span>
        <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
      </div>
    </Link>
  );
}

export function TeslaStatusSummary({ vehicle }: { vehicle: TeslaFleetRow['vehicle'] }) {
  const status = getTeslaStatus(vehicle);
  const tone = status.level === 'critical' ? 'red' : status.level === 'attention' ? 'amber' : 'green';
  return <StatusChip label={status.label} tone={tone} />;
}
