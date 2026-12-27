import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  ChevronRight,
  Gauge,
  Plus,
  Thermometer,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { CreateOrderSheet } from '../components/sheets/CreateOrderSheet';
import { SohRing } from '../components/charts/Charts';
import { TeslaCarSilhouette } from '../components/tesla/TeslaWidgets';
import { BrandTag, StatusChip } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHead } from '../components/ui/SectionHead';
import { useAdmin } from '../store/AdminStore';
import { getTeslaFleet } from '../store/selectors';
import { getTeslaAlerts, getTeslaFleetStats, TESLA_DIAGNOSTICS, TESLA_KNOWLEDGE } from '../utils/tesla';
import { formatMoney, formatMileage, monogram } from '../utils/format';

const DIAGNOSTIC_ICONS = {
  bms: BatteryCharging,
  thermal: Thermometer,
  brake: Wrench,
  tire: Gauge,
  cabin: Wind,
  charge: Zap,
} as const;

export function TeslaPage() {
  const { state } = useAdmin();
  const now = new Date();
  const [filter, setFilter] = useState<'all' | 'attention'>('all');
  const [orderPackageId, setOrderPackageId] = useState<string | null>(null);

  const fleet = getTeslaFleet(state);
  const stats = getTeslaFleetStats(state.vehicles);
  const filteredFleet = filter === 'attention' ? fleet.filter((row) => row.status.level !== 'healthy') : fleet;
  const teslaPackages = state.packages.filter(
    (pkg) =>
      pkg.active &&
      pkg.brands.includes('tesla') &&
      (pkg.category === 'tesla_care' || pkg.category === 'tesla_health'),
  );
  const monthTeslaOrders = state.orders.filter((order) => {
    if (order.status === 'cancelled') return false;
    const vehicle = state.vehicles.find((item) => item.id === order.vehicleId);
    if (vehicle?.brand !== 'tesla') return false;
    const created = new Date(order.createdAt);
    return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth();
  }).length;

  return (
    <div className="page page--tesla">
      <header className="page-head">
        <div className="page-head__main">
          <Link to="/" className="back-link">
            <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" className="back-link__icon" />
            返回工作台
          </Link>
          <span className="eyebrow mono">TESLA SPECIALIST PROGRAM · 西北旺</span>
          <h1 className="page-title">特斯拉专修中心</h1>
          <p className="page-sub">
            从 BMS 数据流到热泵八通阀，用检测数据说话的特斯拉养护体系。专为 Model 3 / Y / S / X 打造，不做“电车当油车养”的套餐。
          </p>
        </div>
        <div className="page-head__actions">
          <Link to="/members" className="btn btn--ghost">
            特斯拉车主档案
          </Link>
          <button type="button" className="btn btn--primary" onClick={() => setOrderPackageId('pkg-tsl-care')}>
            <Plus size={16} strokeWidth={2.4} aria-hidden="true" /> 特斯拉开单
          </button>
        </div>
      </header>

      <section className="tesla-hero" aria-labelledby="tesla-hero-title">
        <div className="tesla-hero__grid" aria-hidden="true" />
        <div className="tesla-hero__content">
          <span className="live-pill live-pill--dark">
            <span className="live-dot" aria-hidden="true" /> TESLA SPECIALIST · 三电深检
          </span>
          <h2 id="tesla-hero-title" className="tesla-hero__title">
            比续航数字，
            <br />
            更懂电池包的真实状态。
          </h2>
          <p className="tesla-hero__copy">
            北京冬季低温 + 融雪剂 + 沙尘，是特斯拉最典型的用车剖面。我们把三电、热管理、制动、轮胎底盘、座舱空气与充电系统拆成 6 个维度、38 个检测点，每一项都有数据记录与养护建议。
          </p>
          <div className="tesla-hero__stats">
            <div>
              <span>在管特斯拉</span>
              <strong className="num">{stats.total}<small> 台</small></strong>
            </div>
            <div>
              <span>平均电池健康</span>
              <strong className="num">{stats.averageSoh.toFixed(1)}<small>%</small></strong>
            </div>
            <div>
              <span>需关注车辆</span>
              <strong className="num">{stats.attentionCount}<small> 台</small></strong>
            </div>
            <div>
              <span>本月特斯拉工单</span>
              <strong className="num">{monthTeslaOrders}<small> 单</small></strong>
            </div>
          </div>
        </div>
        <div className="tesla-hero__visual">
          <TeslaCarSilhouette className="tesla-hero__car" />
          <div className="tesla-hero__spec mono">
            <span>BMS</span>
            <span>HEAT PUMP</span>
            <span>OCTOVALVE</span>
            <span>CALIPER</span>
            <span>16V LV</span>
          </div>
          <div className="tesla-hero__chips">
            <span className="tesla-hero__chip">
              <span className="tone-dot tone--red" aria-hidden="true" /> {stats.criticalCount} 台优先处理
            </span>
            <span className="tesla-hero__chip">
              <span className="tone-dot tone--amber" aria-hidden="true" /> {stats.alertCount} 项健康提醒
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="tesla-standard-title" className="page-section">
        <SectionHead
          kicker="SIX-DIMENSION STANDARD · 六维检测"
          title="特斯拉六维专修标准"
          subtitle="每一台特斯拉进店，都按同一套流程记录数据；先检测，再给方案。"
        />
        <div className="diag-grid">
          {TESLA_DIAGNOSTICS.map((dimension) => {
            const Icon = DIAGNOSTIC_ICONS[dimension.id as keyof typeof DIAGNOSTIC_ICONS] ?? Zap;
            return (
              <article key={dimension.id} className="diag-card">
                <div className="diag-card__top">
                  <span className="diag-card__icon">
                    <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="diag-card__index mono">{dimension.index} / {dimension.code}</span>
                </div>
                <h3 className="diag-card__title">{dimension.title}</h3>
                <span className="diag-card__sub mono">{dimension.subtitle}</span>
                <ul className="diag-card__list">
                  {dimension.items.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="diag-card__note">{dimension.note}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="tesla-fleet-title" className="page-section">
        <SectionHead
          kicker="LIVE FLEET · 在管车辆"
          title="在管特斯拉健康看板"
          subtitle="按风险优先级排序；点击任意车辆进入会员详情，查看完整三电档案与施工记录。"
          action={
            <div className="segmented" role="group" aria-label="筛选特斯拉车辆">
              <button
                type="button"
                className={`segmented__btn ${filter === 'all' ? 'is-active' : ''}`}
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                全部 {stats.total}
              </button>
              <button
                type="button"
                className={`segmented__btn ${filter === 'attention' ? 'is-active' : ''}`}
                aria-pressed={filter === 'attention'}
                onClick={() => setFilter('attention')}
              >
                需关注 {stats.attentionCount}
              </button>
            </div>
          }
        />
        {filteredFleet.length === 0 ? (
          <div className="card card--pad">
            <EmptyState
              icon={CheckCircle2}
              title="暂无需要关注的特斯拉"
              description="当前车辆六维数据均在健康区间，可按计划进行常规养护。"
            />
          </div>
        ) : (
          <div className="fleet-list">
            {filteredFleet.map(({ vehicle, member, status }) => {
              const health = vehicle.tesla;
              if (!health) return null;
              const alerts = getTeslaAlerts(vehicle);
              const topAlert = alerts[0];
              const tone = status.level === 'critical' ? 'red' : status.level === 'attention' ? 'amber' : 'green';
              const ringLevel = status.level === 'critical' ? 'danger' : status.level === 'attention' ? 'warn' : 'ok';
              return (
                <Link
                  key={vehicle.id}
                  to={`/members/${member.id}`}
                  className="fleet-row"
                  aria-label={`查看 ${member.name} · ${vehicle.model} 的完整档案`}
                >
                  <div className="fleet-row__id">
                    <span className="avatar avatar--md avatar--ink">{monogram(member.name)}</span>
                    <div className="fleet-row__name">
                      <div className="fleet-row__title">
                        <strong>{member.name}</strong>
                        <BrandTag brand="tesla" compact />
                      </div>
                      <span className="fleet-row__model">{vehicle.model}</span>
                      <span className="fleet-row__meta mono">
                        {vehicle.plate} · {formatMileage(vehicle.mileage)} · {vehicle.year}
                      </span>
                    </div>
                  </div>
                  <div className="fleet-row__soh">
                    <SohRing value={health.batterySoh} level={ringLevel} size={70} label="SOH" />
                    <div>
                      <span>满电表显</span>
                      <strong className="num">{health.rangeKm} km</strong>
                      <span className="fleet-row__sw mono">SW {health.softwareVersion}</span>
                    </div>
                  </div>
                  <div className="fleet-row__metrics">
                    <div>
                      <span>四轮胎压</span>
                      <strong className="num">{health.tirePressure.map((v) => v.toFixed(1)).join(' / ')} bar</strong>
                    </div>
                    <div>
                      <span>单体压差</span>
                      <strong className={`num ${health.cellDeltaMv > 30 ? 'is-danger' : ''}`}>{health.cellDeltaMv} mV</strong>
                    </div>
                    <div>
                      <span>刹车油含水</span>
                      <strong className={`num ${health.brakeFluidMoisturePct >= 3 ? 'is-danger' : ''}`}>
                        {health.brakeFluidMoisturePct.toFixed(1)}%
                      </strong>
                    </div>
                    <div>
                      <span>滤芯 / 干燥剂</span>
                      <strong className="num">
                        {health.cabinFilterDueDays <= 0 ? `超期 ${Math.abs(health.cabinFilterDueDays)} 天` : `${health.cabinFilterDueDays} 天`}
                        {' / '}
                        {health.desiccantDueDays <= 0 ? `超期 ${Math.abs(health.desiccantDueDays)} 天` : `${health.desiccantDueDays} 天`}
                      </strong>
                    </div>
                  </div>
                  <div className="fleet-row__status">
                    <StatusChip label={status.label} tone={tone} />
                    <span className={`fleet-row__alert ${topAlert?.level === 'danger' ? 'is-danger' : topAlert ? 'is-warn' : 'is-ok'}`}>
                      {topAlert ? topAlert.title : '六维健康'}
                    </span>
                    {alerts.length > 1 ? <span className="fleet-row__more">另有 {alerts.length - 1} 项提醒</span> : null}
                  </div>
                  <ChevronRight size={18} strokeWidth={2} className="fleet-row__arrow" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="tesla-packages-title" className="page-section">
        <SectionHead
          kicker="TESLA CARE PACKAGES · 专享套餐"
          title="特斯拉养护套餐"
          subtitle="从三电体检到精工无忧年卡，按车辆状态与用车强度自由选择。"
          link={{ to: '/packages', label: '全部套餐' }}
        />
        <div className="tesla-pkg-strip">
          {teslaPackages.map((pkg) => (
            <article key={pkg.id} className="tesla-pkg-card">
              <div className="tesla-pkg-card__top">
                <span className="eyebrow mono">{pkg.category === 'tesla_health' ? 'E-TECH' : 'TESLA CARE'}</span>
                {pkg.tag ? <span className="mini-tag">{pkg.tag}</span> : null}
              </div>
              <h3>{pkg.name}</h3>
              <p>{pkg.subtitle}</p>
              <ul>
                {pkg.items.slice(0, 3).map((item) => (
                  <li key={item}>{item}</li>
                ))}
                {pkg.items.length > 3 ? <li className="tesla-pkg-card__more">另有 {pkg.items.length - 3} 项服务内容</li> : null}
              </ul>
              <div className="tesla-pkg-card__foot">
                <div className="price">
                  <strong className="num">{formatMoney(pkg.price)}</strong>
                  <span className="num">{formatMoney(pkg.originalPrice)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn--volt btn--sm"
                  onClick={() => setOrderPackageId(pkg.id)}
                  aria-label={`售卡开单 ${pkg.name}`}
                >
                  售卡开单
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="tesla-notes-title" className="page-section">
        <SectionHead
          kicker="FIELD NOTES · 北京用车笔记"
          title="只讲有用的特斯拉养护细节"
          subtitle="以下为纵横养护建议，具体以车辆提示与到店检测数据为准。"
        />
        <div className="knowledge-grid">
          {TESLA_KNOWLEDGE.map((note) => (
            <article key={note.code} className="knowledge-card">
              <div className="knowledge-card__top">
                <span className="eyebrow mono">{note.code}</span>
                <span className="mini-tag">{note.tag}</span>
              </div>
              <h3>{note.title}</h3>
              <p>{note.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="tesla-cta">
        <div>
          <span className="eyebrow mono">NEXT STEP · 立即体验</span>
          <h2>给特斯拉车主一次有数据依据的养护。</h2>
          <p>从三电深度体检或空调净舱开始，建立第一份可对比的车辆健康基线。</p>
        </div>
        <div className="tesla-cta__actions">
          <button type="button" className="btn btn--volt" onClick={() => setOrderPackageId('pkg-tsl-bms')}>
            开三电体检单 <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <Link to="/packages" className="btn btn--dark-ghost">
            查看全部特斯拉套餐
          </Link>
        </div>
      </section>

      <CreateOrderSheet
        open={orderPackageId !== null}
        onClose={() => setOrderPackageId(null)}
        prefill={orderPackageId ? { packageId: orderPackageId } : undefined}
      />
    </div>
  );
}
