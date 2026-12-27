import { useMemo, useState } from 'react';
import { App } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { ADMIN_NAME, ADMIN_ROLE, STORE_BRANCH } from '../config/app';
import { ORDER_STATUS_META } from '../config/domainMeta';
import { AreaSparkline, DonutChart, ProgressBar } from '../components/charts/Charts';
import { AppointmentFormSheet } from '../components/sheets/AppointmentFormSheet';
import { CreateOrderSheet, type CreateOrderPrefill } from '../components/sheets/CreateOrderSheet';
import { MemberFormSheet } from '../components/sheets/MemberFormSheet';
import { TeslaCarSilhouette, TeslaMiniCard } from '../components/tesla/TeslaWidgets';
import { StatusChip } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHead } from '../components/ui/SectionHead';
import { useAdmin } from '../store/AdminStore';
import {
  getDashboardMetrics,
  getMemberById,
  getOrderProgress,
  getTeslaFleet,
  getTodayAppointmentsSorted,
  getVehicleById,
} from '../store/selectors';
import { formatDateFullCN, formatMonthDayCN, greetingForHour, weekdayCN } from '../utils/date';
import { formatMoney, formatWan } from '../utils/format';
import { getTeslaFleetStats } from '../utils/tesla';

const ACTIVE_ORDER_WEIGHT: Record<string, number> = { in_progress: 0, pending: 1, ready: 2 };

export function DashboardPage() {
  const { state, setAppointmentStatus } = useAdmin();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const now = new Date();

  const [orderOpen, setOrderOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState<CreateOrderPrefill | undefined>(undefined);
  const [memberOpen, setMemberOpen] = useState(false);
  const [appointmentOpen, setAppointmentOpen] = useState(false);

  const metrics = useMemo(() => getDashboardMetrics(state, now), [state, now]);
  const fleet = useMemo(() => getTeslaFleet(state), [state]);
  const fleetStats = useMemo(() => getTeslaFleetStats(state.vehicles), [state.vehicles]);
  const todayAppointments = useMemo(() => getTodayAppointmentsSorted(state, now), [state, now]);
  const activePreview = useMemo(
    () =>
      state.orders
        .filter((order) => ['in_progress', 'pending', 'ready'].includes(order.status))
        .sort(
          (a, b) =>
            (ACTIVE_ORDER_WEIGHT[a.status] ?? 9) - (ACTIVE_ORDER_WEIGHT[b.status] ?? 9) ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, 3),
    [state.orders],
  );

  const openOrder = (prefill?: CreateOrderPrefill) => {
    setOrderPrefill(prefill);
    setOrderOpen(true);
  };

  const handleCheckIn = (appointmentId: string, name: string) => {
    const result = setAppointmentStatus(appointmentId, 'arrived');
    if (!result.ok) {
      message.error(result.error ?? '签到失败');
      return;
    }
    message.success(`${name} 已到店签到，请安排接待开单`);
  };

  const quickActions = [
    {
      label: '开单',
      sub: '新建工单',
      tone: 'blue',
      icon: ClipboardList,
      onClick: () => openOrder(undefined),
    },
    {
      label: '新增会员',
      sub: '会员 + 车辆',
      tone: 'volt',
      icon: UserPlus,
      onClick: () => setMemberOpen(true),
    },
    {
      label: '预约登记',
      sub: '安排到店',
      tone: 'amber',
      icon: CalendarPlus,
      onClick: () => setAppointmentOpen(true),
    },
    {
      label: '售卡',
      sub: '套餐开单',
      tone: 'red',
      icon: CreditCard,
      onClick: () => openOrder({ packageId: 'pkg-tsl-care' }),
    },
  ] as const;

  return (
    <div className="page page--dashboard">
      <header className="page-head page-head--dashboard">
        <div className="page-head__main">
          <span className="eyebrow mono">COMMAND CENTER · {formatDateFullCN(now)}</span>
          <h1 className="page-title">
            {greetingForHour(now.getHours())}，{ADMIN_NAME}
            <span className="title-role">{ADMIN_ROLE}</span>
          </h1>
          <p className="page-sub">
            {STORE_BRANCH}今日营业中 · 6 个工位 · {weekdayCN(now)} {now.getHours()}:{String(now.getMinutes()).padStart(2, '0')} 更新
          </p>
        </div>
        <div className="page-head__actions hide-mobile">
          <button type="button" className="btn btn--ghost" onClick={() => setMemberOpen(true)}>
            <UserPlus size={16} strokeWidth={2.2} aria-hidden="true" /> 新增会员
          </button>
          <button type="button" className="btn btn--primary" onClick={() => openOrder(undefined)}>
            <ClipboardList size={16} strokeWidth={2.2} aria-hidden="true" /> 开单
          </button>
        </div>
      </header>

      <div className="dash-grid">
        <section className="dash-hero" aria-labelledby="today-revenue-label">
          <div className="dash-hero__grid" aria-hidden="true" />
          <div className="dash-hero__main">
            <div className="dash-hero__top">
              <span className="live-pill live-pill--dark">
                <span className="live-dot" aria-hidden="true" /> LIVE · 今日经营
              </span>
              <span className="dash-hero__date mono">{formatMonthDayCN(now)} · {weekdayCN(now)}</span>
            </div>
            <span className="dash-hero__label" id="today-revenue-label">
              今日营收
            </span>
            <div className="dash-hero__revenue">
              <strong className="num" data-testid="today-revenue">
                {formatMoney(metrics.todayRevenue)}
              </strong>
              <span className="dash-hero__delta">
                <TrendingUp size={14} strokeWidth={2.2} aria-hidden="true" />
                {metrics.todayOrders} 单 · 客单 {formatMoney(metrics.averageOrderValue)}
              </span>
            </div>
            <div className="dash-hero__substats">
              <div>
                <span>在店车辆</span>
                <strong className="num">{metrics.activeOrders}</strong>
              </div>
              <div>
                <span>待交付</span>
                <strong className="num">{metrics.readyOrders}</strong>
              </div>
              <div>
                <span>今日新增会员</span>
                <strong className="num">+{metrics.todayNewMembers}</strong>
              </div>
              <div>
                <span>今日预约</span>
                <strong className="num">{metrics.todayAppointments}</strong>
              </div>
            </div>
            <div className="dash-hero__goal">
              <div className="dash-hero__goal-head">
                <span>
                  本月目标 <strong className="num">{formatWan(metrics.monthRevenue)}</strong> /{' '}
                  {formatWan(metrics.monthlyTarget)}
                </span>
                <span className="mono">{metrics.targetProgress}%</span>
              </div>
              <div
                className="hero-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={metrics.targetProgress}
                aria-label="本月营收目标进度"
              >
                <span style={{ width: `${metrics.targetProgress}%` }} />
              </div>
            </div>
          </div>

          <div className="dash-hero__chart">
            <div className="dash-hero__chart-head">
              <span>近 7 日营收</span>
              <strong className="num">{formatMoney(metrics.weeklySeries.reduce((sum, point) => sum + point.value, 0))}</strong>
            </div>
            <AreaSparkline data={metrics.weeklySeries} ariaLabel="近 7 日营收趋势" />
            <div className="dash-hero__chart-foot">
              <span><span className="tone-dot tone--volt" aria-hidden="true" /> 日营收</span>
              <span>峰值日 {formatMoney(Math.max(...metrics.weeklySeries.map((point) => point.value)))}</span>
            </div>
          </div>
          <TeslaCarSilhouette className="dash-hero__silhouette" />
        </section>

        <section className="card card--pad dash-quick" aria-label="快捷操作">
          <SectionHead kicker="QUICK · 快捷入口" title="快捷操作" />
          <div className="quick-grid">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  className={`quick-tile quick-tile--${action.tone}`}
                  onClick={action.onClick}
                  aria-label={`${action.label}：${action.sub}`}
                >
                  <span className="quick-tile__icon">
                    <Icon size={19} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="quick-tile__text">
                    <strong>{action.label}</strong>
                    <span>{action.sub}</span>
                  </span>
                  <ArrowUpRight size={15} strokeWidth={2} className="quick-tile__arrow" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <div className="quick-summary">
            <div>
              <span>会员总数</span>
              <strong className="num">{metrics.totalMembers}</strong>
            </div>
            <div>
              <span>特斯拉车主</span>
              <strong className="num">{metrics.teslaMembers}</strong>
            </div>
            <div>
              <span>待交接</span>
              <strong className="num">{metrics.readyOrders}</strong>
            </div>
          </div>
        </section>

        <section className="card card--pad dash-tesla" aria-labelledby="dash-tesla-title">
          <SectionHead
            kicker="TESLA SPECIALIST · 三电与热管理"
            title="特斯拉专修看板"
            subtitle={`在管 ${fleet.length} 台 · 平均 SOH ${fleetStats.averageSoh.toFixed(1)}% · ${fleetStats.attentionCount} 台有健康提醒`}
            link={{ to: '/tesla', label: '专修中心' }}
          />
          <div className="tesla-scroll">
            {fleet.map((row) => (
              <TeslaMiniCard key={row.vehicle.id} row={row} />
            ))}
          </div>
        </section>

        <section className="card card--pad dash-schedule" aria-labelledby="dash-schedule-title">
          <SectionHead
            kicker="TODAY · 今日预约"
            title="到店日程"
            subtitle={`${todayAppointments.length} 位预约 · ${metrics.pendingAppointments} 位待到店`}
            link={{ to: '/appointments', label: '全部预约' }}
          />
          {todayAppointments.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              title="今日暂无预约"
              description="可登记新的到店预约，或查看明日日程。"
              compact
            />
          ) : (
            <div className="schedule-list">
              {todayAppointments.slice(0, 4).map((appointment) => (
                <div
                  key={appointment.id}
                  className={`schedule-row ${appointment.status === 'completed' ? 'is-completed' : ''}`}
                  data-testid={`schedule-row-${appointment.id}`}
                >
                  <span className="schedule-row__time num">{appointment.time}</span>
                  <div className="schedule-row__body">
                    <div className="schedule-row__title">
                      <strong>{appointment.customerName}</strong>
                      <span className="schedule-row__plate mono">
                        {appointment.vehicleLabel.split(' · ').slice(-1)[0]}
                      </span>
                    </div>
                    <span className="schedule-row__service">
                      {appointment.serviceName} · {appointment.technicianName}
                    </span>
                  </div>
                  <div className="schedule-row__action">
                    {appointment.status === 'booked' ? (
                      <button
                        type="button"
                        className="btn btn--sm btn--volt"
                        onClick={() => handleCheckIn(appointment.id, appointment.customerName)}
                        aria-label={`${appointment.customerName} 到店签到`}
                      >
                        到店
                      </button>
                    ) : appointment.status === 'arrived' ? (
                      <StatusChip label="已到店" tone="volt" />
                    ) : (
                      <StatusChip label="已接待" tone="green" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card card--pad dash-orders" aria-labelledby="dash-orders-title">
          <SectionHead
            kicker="IN BAY · 在店工单"
            title="施工进度"
            subtitle={`${metrics.activeOrders} 台在店 · ${metrics.inProgressOrders} 台施工中`}
            link={{ to: '/orders', label: '工单看板' }}
          />
          {activePreview.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="当前没有在店车辆"
              description="在工单看板开单后，施工进度会实时同步到这里。"
              compact
            />
          ) : (
            <div className="mini-order-list">
              {activePreview.map((order) => {
                const progress = getOrderProgress(order);
                const member = getMemberById(state, order.memberId);
                const vehicle = getVehicleById(state, order.vehicleId);
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <Link key={order.id} to={`/orders/${order.id}`} className="mini-order">
                    <div className="mini-order__top">
                      <div className="mini-order__title">
                        <strong>{order.packageName}</strong>
                        <span>{member?.name ?? '会员'} · {vehicle?.plate ?? '车辆'}</span>
                      </div>
                      <StatusChip label={meta.label} tone={meta.tone} />
                    </div>
                    <div className="mini-order__progress">
                      <ProgressBar
                        value={progress.percent}
                        tone={order.status === 'ready' ? 'green' : 'ink'}
                        label={`${order.packageName} 施工进度`}
                      />
                      <span className="num">{progress.done}/{progress.total}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="card card--pad dash-packages" aria-labelledby="dash-packages-title">
          <SectionHead
            kicker="HOT · 成交排行"
            title="热门套餐"
            subtitle="按累计成交单量排序"
            link={{ to: '/packages', label: '套餐中心' }}
          />
          <div className="hot-list">
            {metrics.hotPackages.slice(0, 4).map((row, index) => (
              <Link key={row.pkg.id} to="/packages" className="hot-row">
                <span className="hot-row__rank mono">{String(index + 1).padStart(2, '0')}</span>
                <span className="hot-row__body">
                  <strong>{row.pkg.name}</strong>
                  <span>已售 {row.sold} 单 · 会员价 {formatMoney(row.pkg.price)}</span>
                </span>
                <ArrowUpRight size={16} strokeWidth={2} className="hot-row__arrow" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <section className="card card--pad dash-mix" aria-labelledby="dash-mix-title">
          <SectionHead
            kicker="FLEET MIX · 车型结构"
            title="在管车型"
            subtitle={`${metrics.totalVehicles} 台在管车辆`}
            link={{ to: '/members', label: '会员档案' }}
          />
          <div className="mix-body">
            <DonutChart
              data={metrics.brandMix.map((slice) => ({
                label: slice.label,
                color: slice.color,
                count: slice.count,
                pct: slice.pct,
              }))}
              centerValue={String(metrics.totalVehicles)}
              centerLabel="台在管"
            />
            <ul className="mix-legend">
              {metrics.brandMix.map((slice) => (
                <li key={slice.brand}>
                  <span className="mix-legend__dot" style={{ background: slice.color }} aria-hidden="true" />
                  <span className="mix-legend__label">{slice.label}</span>
                  <strong className="num">{slice.count}</strong>
                  <span className="mix-legend__pct num">{slice.pct}%</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <CreateOrderSheet
        open={orderOpen}
        onClose={() => {
          setOrderOpen(false);
          setOrderPrefill(undefined);
        }}
        prefill={orderPrefill}
        onCreated={({ orderId }) => {
          if (orderId) navigate(`/orders/${orderId}`);
        }}
      />
      <MemberFormSheet
        open={memberOpen}
        onClose={() => setMemberOpen(false)}
        mode="create"
        onCreated={(memberId) => {
          if (memberId) navigate(`/members/${memberId}`);
        }}
      />
      <AppointmentFormSheet
        open={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
        onCreated={() => navigate('/appointments')}
      />
    </div>
  );
}
