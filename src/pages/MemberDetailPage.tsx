import { useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BatteryCharging,
  CalendarDays,
  CarFront,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  Edit3,
  Gauge,
  Phone,
  Plus,
  ShieldCheck,
  Thermometer,
  TriangleAlert,
  Wallet,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_METHODS, TIERS, BRANDS } from '../config/domainMeta';
import { CreateOrderSheet, type CreateOrderPrefill } from '../components/sheets/CreateOrderSheet';
import { AddVehicleSheet, TopUpSheet } from '../components/sheets/MemberDetailSheets';
import { MemberFormSheet } from '../components/sheets/MemberFormSheet';
import { ProgressBar, SohRing } from '../components/charts/Charts';
import { BrandTag, StatusChip, TierBadge } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHead } from '../components/ui/SectionHead';
import { useAdmin } from '../store/AdminStore';
import {
  getMemberById,
  getMemberOrders,
  getMemberVehicles,
  getOrderProgress,
} from '../store/selectors';
import type { MemberTier, Order, Vehicle } from '../types/domain';
import { formatDateKeyShort, formatMonthDayTime, formatRelativeDay, formatTime } from '../utils/date';
import { formatMoney, formatMileage, formatNumber, formatPhone, monogram } from '../utils/format';
import { getTeslaAlerts, getTeslaStatus } from '../utils/tesla';

const TIER_PERKS: Record<MemberTier, string> = {
  black: '工时 8 折 · 免费取送车 4 次 / 年 · 专属顾问 1 对 1',
  gold: '工时 9 折 · 优先预约 · 生日月座舱礼遇',
  silver: '工时 95 折 · 积分 1.2 倍 · 会员日活动',
  basic: '消费积分回馈 · 会员日专属券',
};

const VEHICLE_ALERT_ICON: Record<string, typeof Zap> = {
  三电: BatteryCharging,
  热管理: Thermometer,
  制动: Wrench,
  轮胎: Gauge,
  座舱: Wind,
  充电: Zap,
};

function quickSellPackage(vehicle: Vehicle | undefined): string {
  if (!vehicle) return 'pkg-black';
  if (vehicle.brand === 'tesla') return 'pkg-tsl-care';
  if (vehicle.brand === 'landrover') return 'pkg-lr-terrain';
  return 'pkg-de-care';
}

export function MemberDetailPage() {
  const { memberId } = useParams();
  const { state } = useAdmin();
  const now = new Date();

  const [orderOpen, setOrderOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState<CreateOrderPrefill | undefined>(undefined);
  const [editOpen, setEditOpen] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);

  const member = useMemo(() => getMemberById(state, memberId), [state, memberId]);
  const vehicles = useMemo(
    () => (member ? getMemberVehicles(state, member.id) : []),
    [state, member],
  );
  const orders = useMemo(
    () => (member ? getMemberOrders(state, member.id) : []),
    [state, member],
  );

  if (!member) {
    return (
      <div className="page">
        <Link to="/members" className="back-link">
          <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" /> 返回会员档案
        </Link>
        <div className="card card--pad">
          <EmptyState
            icon={CarFront}
            title="未找到该会员档案"
            description="会员可能已被删除或链接有误，请返回会员列表重新查找。"
            action={
              <Link to="/members" className="btn btn--primary">
                返回会员档案
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const primaryVehicle = vehicles[0];
  const validOrders = orders.filter((order) => order.status !== 'cancelled');
  const totalSpent = validOrders.reduce((sum, order) => sum + order.amount, 0);
  const visitCount = validOrders.length;
  const lastVisit = validOrders[0]?.createdAt;
  const tierMeta = TIERS[member.tier];

  const openOrder = (prefill?: CreateOrderPrefill) => {
    setOrderPrefill(prefill);
    setOrderOpen(true);
  };

  const openSell = () => {
    openOrder({
      memberId: member.id,
      vehicleId: primaryVehicle?.id,
      packageId: quickSellPackage(primaryVehicle),
    });
  };

  return (
    <div className="page page--member-detail">
      <Link to="/members" className="back-link">
        <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" /> 返回会员档案
      </Link>

      <header className="member-head">
        <div className="member-head__identity">
          <span className="avatar avatar--xl avatar--ink">{monogram(member.name)}</span>
          <div className="member-head__main">
            <div className="member-head__name-row">
              <h1 className="member-head__name">{member.name}</h1>
              <TierBadge tier={member.tier} />
              {member.status === 'dormant' ? <StatusChip label="沉睡会员" tone="neutral" /> : null}
            </div>
            <div className="member-head__meta">
              <a href={`tel:${member.phone}`} className="member-head__phone">
                <Phone size={14} strokeWidth={2} aria-hidden="true" /> {formatPhone(member.phone)}
              </a>
              <span className="mono">NO. ZC-{member.id.replace('m-', '').toUpperCase()}</span>
              <span>加入于 {formatDateKeyShort(member.joinedAt.slice(0, 10))}</span>
            </div>
            <div className="member-head__tags">
              {member.tags.map((tag) => (
                <span key={tag} className="mini-tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="member-head__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              openOrder({ memberId: member.id, vehicleId: primaryVehicle?.id })
            }
          >
            <ClipboardList size={16} strokeWidth={2.2} aria-hidden="true" /> 开单
          </button>
          <button type="button" className="btn btn--volt member-sell-btn" onClick={openSell}>
            <CreditCard size={16} strokeWidth={2.2} aria-hidden="true" /> 售卡 / 续费
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setTopUpOpen(true)}>
            <Wallet size={16} strokeWidth={2.1} aria-hidden="true" /> 储值
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setEditOpen(true)}>
            <Edit3 size={16} strokeWidth={2.1} aria-hidden="true" /> 编辑
          </button>
        </div>
      </header>

      <div className="member-layout">
        <aside className="member-side">
          <section
            className="member-pass"
            aria-label={`${member.name} 的${tierMeta.label}`}
            style={{ '--tier-accent': tierMeta.accent } as CSSProperties}
          >
            <div className="member-pass__grid" aria-hidden="true" />
            <div className="member-pass__top">
              <div className="member-pass__brand">
                <span className="member-pass__mark" aria-hidden="true">纵</span>
                <span>
                  <strong>纵横驰骋</strong>
                  <small className="mono">MEMBER CARD · XIBEIWANG</small>
                </span>
              </div>
              <span className="member-pass__tier mono">{tierMeta.en}</span>
            </div>
            <div className="member-pass__tier-name">{tierMeta.label}</div>
            <div className="member-pass__holder">
              <span className="mono">MEMBER</span>
              <strong>{member.name}</strong>
            </div>
            <div className="member-pass__balance">
              <span>储值余额</span>
              <div>
                <strong className="num">{formatMoney(member.balance, 2)}</strong>
                <span className="member-pass__points">
                  积分 <b className="num">{formatNumber(member.points)}</b>
                </span>
              </div>
            </div>
            <div className="member-pass__perks">{TIER_PERKS[member.tier]}</div>
            <div className="member-pass__foot">
              <span className="mono">NO. ZC-{member.id.replace('m-', '').toUpperCase()}</span>
              <span className="member-pass__nfc" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="mono">ZONGHENG AUTO</span>
            </div>
          </section>

          <section className="card card--pad member-assets" aria-label="会员资产与到店统计">
            <div className="asset-stats">
              <div>
                <span>累计消费</span>
                <strong className="num">{formatMoney(totalSpent)}</strong>
              </div>
              <div>
                <span>到店次数</span>
                <strong className="num">{visitCount}</strong>
              </div>
              <div>
                <span>最近到店</span>
                <strong className="num">{lastVisit ? formatRelativeDay(lastVisit.slice(0, 10), now) : '—'}</strong>
              </div>
            </div>
          </section>

          <section className="card card--pad member-profile" aria-labelledby="member-profile-title">
            <SectionHead kicker="NOTES · 客户备注" title="服务偏好与备注" />
            <ul className="profile-facts">
              <li>
                <span>手机号</span>
                <strong>{formatPhone(member.phone)}</strong>
              </li>
              <li>
                <span>会员等级</span>
                <strong>{tierMeta.label}</strong>
              </li>
              <li>
                <span>会员状态</span>
                <strong>{member.status === 'active' ? '正常活跃' : '沉睡待唤醒'}</strong>
              </li>
              <li>
                <span>加入时间</span>
                <strong>{formatDateKeyShort(member.joinedAt.slice(0, 10))}</strong>
              </li>
            </ul>
            <div className="profile-note">
              <span className="eyebrow mono">SERVICE NOTE</span>
              <p>{member.notes || '暂无备注，可在编辑资料中补充车主沟通偏好与历史问题。'}</p>
            </div>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => setEditOpen(true)}>
              <Edit3 size={15} strokeWidth={2.1} aria-hidden="true" /> 编辑会员资料
            </button>
          </section>
        </aside>

        <div className="member-main">
          <section aria-labelledby="member-vehicles-title">
            <SectionHead
              kicker="GARAGE · 车辆档案"
              title={`名下车辆（${vehicles.length}）`}
              subtitle={
                vehicles.some((vehicle) => vehicle.brand === 'tesla')
                  ? '特斯拉车辆已建立六维健康档案，数据随每次到店检测更新。'
                  : '记录车辆基础信息、下次养护建议与历史施工。'
              }
              action={
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAddVehicleOpen(true)}>
                  <Plus size={15} strokeWidth={2.4} aria-hidden="true" /> 添加车辆
                </button>
              }
            />
            {vehicles.length === 0 ? (
              <div className="card card--pad">
                <EmptyState
                  icon={CarFront}
                  title="尚未登记车辆"
                  description="添加车辆后即可为车主匹配套餐并开单。"
                  action={
                    <button type="button" className="btn btn--primary" onClick={() => setAddVehicleOpen(true)}>
                      <Plus size={16} strokeWidth={2.4} aria-hidden="true" /> 添加车辆
                    </button>
                  }
                />
              </div>
            ) : (
              <div className="vehicle-stack">
                {vehicles.map((vehicle) => {
                  const vehicleOrders = orders.filter(
                    (order) => order.vehicleId === vehicle.id && order.status !== 'cancelled',
                  );
                  return (
                    <VehiclePanel
                      key={vehicle.id}
                      vehicle={vehicle}
                      orders={vehicleOrders}
                      now={now}
                      memberTier={member.tier}
                    />
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="member-history-title">
            <SectionHead
              kicker="SERVICE LOG · 服务记录"
              title={`消费与施工记录（${orders.length}）`}
              subtitle="按时间倒序展示开单、施工进度与交付状态。"
              link={{ to: '/orders', label: '全部工单' }}
            />
            {orders.length === 0 ? (
              <div className="card card--pad">
                <EmptyState
                  icon={ClipboardList}
                  title="暂无施工记录"
                  description="点击右上角“开单”为车主选择套餐，记录会立即出现在这里。"
                  action={
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => openOrder({ memberId: member.id, vehicleId: primaryVehicle?.id })}
                    >
                      <ClipboardList size={16} strokeWidth={2.2} aria-hidden="true" /> 为车主开单
                    </button>
                  }
                />
              </div>
            ) : (
              <div className="history-list">
                {orders.map((order) => (
                  <HistoryRow key={order.id} order={order} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <CreateOrderSheet
        open={orderOpen}
        onClose={() => {
          setOrderOpen(false);
          setOrderPrefill(undefined);
        }}
        prefill={orderPrefill}
      />
      <MemberFormSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        mode="edit"
        memberId={member.id}
      />
      <TopUpSheet open={topUpOpen} onClose={() => setTopUpOpen(false)} memberId={member.id} />
      <AddVehicleSheet
        open={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        memberId={member.id}
      />
    </div>
  );
}

function VehiclePanel({
  vehicle,
  orders,
  now,
  memberTier,
}: {
  vehicle: Vehicle;
  orders: Order[];
  now: Date;
  memberTier: MemberTier;
}) {
  const brandMeta = BRANDS[vehicle.brand];
  const lastOrder = orders[0];
  const serviceDueLabel = formatRelativeDay(vehicle.nextServiceDate, now);
  return (
    <article className="vehicle-card" data-testid="vehicle-card">
      <div className="vehicle-card__head">
        <div className="vehicle-card__identity">
          <BrandTag brand={vehicle.brand} />
          <div>
            <h3>{vehicle.model}</h3>
            <span className="vehicle-card__plate mono">{vehicle.plate}</span>
          </div>
        </div>
        <div className="vehicle-card__meta">
          <span>{vehicle.year} 款 · {vehicle.color}</span>
          <span className="num">{formatMileage(vehicle.mileage)}</span>
          <span className="vehicle-card__vin mono">VIN {vehicle.vin ? `${vehicle.vin.slice(0, 6)}…${vehicle.vin.slice(-4)}` : '未登记'}</span>
        </div>
      </div>

      {vehicle.tesla ? (
        <TeslaHealthPanel vehicle={vehicle} now={now} />
      ) : (
        <div className="vehicle-standard">
          <div className="vehicle-standard__next">
            <span className="eyebrow mono">NEXT SERVICE · 下次养护</span>
            <strong>{serviceDueLabel} · {vehicle.nextServiceNote}</strong>
            <span>{formatDateKeyShort(vehicle.nextServiceDate)} · {brandMeta.label} 标准养护流程</span>
          </div>
          <div className="vehicle-standard__grid">
            <div>
              <span>当前里程</span>
              <strong className="num">{formatMileage(vehicle.mileage)}</strong>
            </div>
            <div>
              <span>最近施工</span>
              <strong>{lastOrder ? lastOrder.packageName : '暂无记录'}</strong>
            </div>
            <div>
              <span>最近到店</span>
              <strong className="num">{lastOrder ? formatMonthDayTime(lastOrder.createdAt) : '—'}</strong>
            </div>
          </div>
          <div className="vehicle-standard__badges">
            <StatusChip label={`${brandMeta.label} · 标准养护档案`} tone="neutral" en={brandMeta.en} />
            <span className="mini-tag">当前等级 {TIERS[memberTier].label}</span>
          </div>
        </div>
      )}

      <div className="vehicle-card__foot">
        <span>
          <CalendarDays size={14} strokeWidth={2} aria-hidden="true" /> 下次养护建议：{serviceDueLabel}（{formatDateKeyShort(vehicle.nextServiceDate)}）· {vehicle.nextServiceNote}
        </span>
        <span className="vehicle-card__count">已施工 {orders.length} 次</span>
      </div>
    </article>
  );
}

function TeslaHealthPanel({ vehicle, now }: { vehicle: Vehicle; now: Date }) {
  const health = vehicle.tesla;
  if (!health) return null;
  const alerts = getTeslaAlerts(vehicle);
  const status = getTeslaStatus(vehicle);
  const ringLevel = status.level === 'critical' ? 'danger' : status.level === 'attention' ? 'warn' : 'ok';
  const tone = status.level === 'critical' ? 'red' : status.level === 'attention' ? 'amber' : 'green';
  const tireLabels = ['左前', '右前', '左后', '右后'];

  return (
    <section className="tesla-panel" aria-label={`${vehicle.model} 特斯拉三电健康档案`}>
      <div className="tesla-panel__head">
        <div className="tesla-panel__title">
          <span className="tesla-panel__badge mono">TESLA HEALTH · 六维档案</span>
          <h4>三电与热管理健康快照</h4>
          <p>上次 BMS 检测 {formatRelativeDay(health.lastBmsCheck, now)} · 车机版本 {health.softwareVersion}</p>
        </div>
        <StatusChip label={status.label} tone={tone} en={status.en} />
      </div>

      <div className="tesla-panel__overview">
        <div className="tesla-panel__ring">
          <SohRing value={health.batterySoh} level={ringLevel} size={124} label="电池健康 SOH" />
          <div className="tesla-panel__ring-meta">
            <span>表显满电</span>
            <strong className="num">{health.rangeKm} km</strong>
            <span>低压电池 · {health.lvBattery}</span>
          </div>
        </div>

        <div className="health-grid">
          <div className="health-cell">
            <span>单体压差</span>
            <strong className={`num ${health.cellDeltaMv > 30 ? 'is-danger' : health.cellDeltaMv > 20 ? 'is-warn' : ''}`}>
              {health.cellDeltaMv} <small>mV</small>
            </strong>
            <span className="health-cell__hint">{health.cellDeltaMv > 30 ? '建议 BMS 均衡' : health.cellDeltaMv > 20 ? '观察区间' : '一致性良好'}</span>
          </div>
          <div className="health-cell">
            <span>四轮胎压</span>
            <strong className={`num ${Math.min(...health.tirePressure) < 2.75 ? 'is-danger' : ''}`}>
              {health.tirePressure.map((value) => value.toFixed(1)).join(' / ')} <small>bar</small>
            </strong>
            <span className="health-cell__hint">{tireLabels.map((label, index) => `${label} ${health.tirePressure[index]?.toFixed(1)}`).join(' · ')}</span>
          </div>
          <div className="health-cell">
            <span>轮胎花纹</span>
            <strong className={`num ${health.tireTreadMm < 3.5 ? 'is-warn' : ''}`}>
              {health.tireTreadMm.toFixed(1)} <small>mm</small>
            </strong>
            <span className="health-cell__hint">{health.tireTreadMm < 3.5 ? '接近更换临界，注意偏磨' : '花纹深度正常，按期换位'}</span>
          </div>
          <div className="health-cell">
            <span>刹车油含水率</span>
            <strong className={`num ${health.brakeFluidMoisturePct >= 3 ? 'is-danger' : health.brakeFluidMoisturePct > 2 ? 'is-warn' : ''}`}>
              {health.brakeFluidMoisturePct.toFixed(1)} <small>%</small>
            </strong>
            <span className="health-cell__hint">{health.brakeFluidMoisturePct >= 3 ? '超过 3%，建议更换 DOT4' : health.brakeFluidMoisturePct > 2 ? '建议 3 个月内复测' : '含水率处于健康区间'}</span>
          </div>
          <div className="health-cell">
            <span>充电口温升</span>
            <strong className={`num ${health.chargePortTempC > 30 ? 'is-warn' : ''}`}>
              {health.chargePortTempC.toFixed(1)} <small>℃</small>
            </strong>
            <span className="health-cell__hint">{health.chargePortTempC > 30 ? '快充后偏热，检查触点与枪线' : '直流快充后温升正常'}</span>
          </div>
          <div className="health-cell">
            <span>高压绝缘阻值</span>
            <strong className="num">{health.insulationMOhm.toFixed(1)} <small>MΩ</small></strong>
            <span className="health-cell__hint">高压系统绝缘状态参考</span>
          </div>
        </div>
      </div>

      <div className="health-extras">
        <span className={`health-extra ${health.heatPump ? '' : 'is-warn'}`}>
          <Thermometer size={13} strokeWidth={2} aria-hidden="true" />
          {health.heatPump ? '热泵 / 八通阀 · 已配置' : 'PTC 暖风车型 · 无热泵'}
        </span>
        <span className={`health-extra ${health.cabinFilterDueDays <= 0 ? 'is-danger' : health.cabinFilterDueDays <= 30 ? 'is-warn' : ''}`}>
          <Wind size={13} strokeWidth={2} aria-hidden="true" />
          座舱滤芯：{health.cabinFilterDueDays <= 0 ? `超期 ${Math.abs(health.cabinFilterDueDays)} 天` : `${health.cabinFilterDueDays} 天后到期`}
        </span>
        <span className={`health-extra ${health.desiccantDueDays <= 0 ? 'is-danger' : health.desiccantDueDays <= 45 ? 'is-warn' : ''}`}>
          <Wind size={13} strokeWidth={2} aria-hidden="true" />
          AC 干燥剂：{health.desiccantDueDays <= 0 ? `超期 ${Math.abs(health.desiccantDueDays)} 天` : `${health.desiccantDueDays} 天后到期`}
        </span>
        <span className="health-extra">
          <Clock size={13} strokeWidth={2} aria-hidden="true" /> 上次 BMS 检测 {formatDateKeyShort(health.lastBmsCheck)}
        </span>
        {health.lastBmsCheck ? <span className="health-extra health-extra--muted">数据参考：纵横六维检测标准</span> : null}
      </div>

      {alerts.length > 0 ? (
        <div className="tesla-alerts" aria-label="特斯拉健康提醒">
          {alerts.map((alert) => {
            const Icon = VEHICLE_ALERT_ICON[alert.area] ?? TriangleAlert;
            return (
              <div key={alert.id} className={`tesla-alert tesla-alert--${alert.level}`}>
                <span className="tesla-alert__icon">
                  <Icon size={15} strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <strong>{alert.title}</strong>
                  <span>{alert.detail}</span>
                </div>
                <span className="tesla-alert__area mono">{alert.area}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="tesla-ok">
          <ShieldCheck size={17} strokeWidth={2} aria-hidden="true" />
          <span>六维数据均在健康区间，按建议周期进行下一次检测即可。</span>
        </div>
      )}
    </section>
  );
}

function HistoryRow({ order }: { order: Order }) {
  const meta = ORDER_STATUS_META[order.status];
  const progress = getOrderProgress(order);
  const payment = PAYMENT_METHODS[order.paymentMethod];
  return (
    <Link to={`/orders/${order.id}`} className="history-row" aria-label={`查看工单 ${order.id} ${order.packageName}`}>
      <div className="history-row__date">
        <strong className="num">{formatDateKeyShort(order.createdAt.slice(0, 10))}</strong>
        <span className="num">{formatTime(order.createdAt)}</span>
      </div>
      <div className="history-row__main">
        <div className="history-row__title">
          <strong>{order.packageName}</strong>
          <StatusChip label={meta.label} tone={meta.tone} />
        </div>
        <div className="history-row__meta">
          <span className="mono">{order.id}</span>
          <span>技师 {order.technicianName}</span>
          <span>{payment.label}</span>
          {order.status !== 'completed' && order.status !== 'cancelled' ? (
            <span>施工 {progress.done}/{progress.total}</span>
          ) : null}
        </div>
        {order.status !== 'completed' && order.status !== 'cancelled' ? (
          <ProgressBar value={progress.percent} tone={order.status === 'ready' ? 'green' : 'ink'} label={`${order.id} 施工进度`} />
        ) : null}
      </div>
      <div className="history-row__amount">
        <strong className="num">{formatMoney(order.amount)}</strong>
        <span className="history-row__arrow">
          查看工单 <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
