import { useMemo } from 'react';
import { App } from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserRound,
  Wallet,
  Zap,
} from 'lucide-react';
import { BRANDS, ORDER_FLOW, ORDER_STATUS_META, PAYMENT_METHODS } from '../config/domainMeta';
import { ProgressBar, SohRing } from '../components/charts/Charts';
import { BrandTag, StatusChip, TierBadge } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHead } from '../components/ui/SectionHead';
import { useAdmin } from '../store/AdminStore';
import {
  getMemberById,
  getOrderById,
  getOrderProgress,
  getVehicleById,
} from '../store/selectors';
import type { OrderStatus } from '../types/domain';
import { formatDateTime, formatMonthDayTime, formatTime } from '../utils/date';
import { formatMoney, formatMileage, formatPhone, monogram } from '../utils/format';
import { getTeslaAlerts, getTeslaStatus } from '../utils/tesla';

const STATUS_TONE_CLASS: Record<OrderStatus, string> = {
  pending: 'amber',
  in_progress: 'volt',
  ready: 'blue',
  completed: 'green',
  cancelled: 'neutral',
};

export function OrderDetailPage() {
  const { orderId } = useParams();
  const { state, toggleChecklist, setOrderStatus } = useAdmin();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();

  const order = useMemo(() => getOrderById(state, orderId), [state, orderId]);
  const member = useMemo(() => (order ? getMemberById(state, order.memberId) : undefined), [state, order]);
  const vehicle = useMemo(() => (order ? getVehicleById(state, order.vehicleId) : undefined), [state, order]);

  if (!order) {
    return (
      <div className="page">
        <Link to="/orders" className="back-link">
          <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" /> 返回服务工单
        </Link>
        <div className="card card--pad">
          <EmptyState
            icon={ClipboardList}
            title="未找到该工单"
            description="工单号可能有误，或数据已被重置，请返回工单看板重新选择。"
            action={
              <Link to="/orders" className="btn btn--primary">
                返回工单看板
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status];
  const progress = getOrderProgress(order);
  const progressPercent = progress.percent;
  const editable = order.status === 'pending' || order.status === 'in_progress' || order.status === 'ready';
  const currentFlowIndex = ORDER_FLOW.indexOf(order.status);
  const eventFor = (status: OrderStatus) => [...order.events].reverse().find((event) => event.status === status);
  const payment = PAYMENT_METHODS[order.paymentMethod];
  const teslaStatus = vehicle?.tesla ? getTeslaStatus(vehicle) : undefined;
  const teslaAlerts = vehicle?.tesla ? getTeslaAlerts(vehicle) : [];

  const transition = (status: OrderStatus, successText: string) => {
    const result = setOrderStatus(order.id, status);
    if (!result.ok) {
      message.error(result.error ?? '状态更新失败');
      return;
    }
    message.success(successText);
  };

  const handlePrimaryAction = () => {
    if (order.status === 'pending') {
      transition('in_progress', '车辆已开始施工，可逐项确认施工清单');
      return;
    }
    if (order.status === 'in_progress') {
      if (progress.done < progress.total) {
        modal.confirm({
          title: '仍有施工项未勾选',
          content: `还有 ${progress.total - progress.done} 项施工内容未确认完成，仍要将工单转为「待交付」吗？建议先完成全部施工项并在终检后交付。`,
          okText: '仍要转待交付',
          cancelText: '继续施工',
          onOk: () => transition('ready', '施工已完成，工单已转为待交付'),
        });
        return;
      }
      transition('ready', '施工已完成，工单已转为待交付');
      return;
    }
    if (order.status === 'ready') {
      transition('completed', '已交付车主，本单已归档');
    }
  };

  const handleCancel = () => {
    modal.confirm({
      title: '取消该工单？',
      content:
        order.paymentMethod === 'balance'
          ? `取消后，已支付的会员储值 ${formatMoney(order.amount)} 将原路退回，积分同步扣回。此操作不可撤销。`
          : `取消后将扣回本单积分 ${order.pointsEarned} 分。此操作不可撤销，如需退款请线下处理。`,
      okText: '确认取消订单',
      cancelText: '暂不取消',
      okButtonProps: { danger: true },
      onOk: () => {
        transition('cancelled', order.paymentMethod === 'balance' ? '订单已取消，储值已原路退回' : '订单已取消');
      },
    });
  };

  const handleToggleItem = (itemId: string) => {
    const previousStatus = order.status;
    const result = toggleChecklist(order.id, itemId);
    if (!result.ok) {
      message.error(result.error ?? '无法更新施工项');
      return;
    }
    if (result.orderStatus && result.orderStatus !== previousStatus) {
      if (result.orderStatus === 'ready') {
        message.success('全部施工项已完成，工单已自动转为待交付');
      } else if (result.orderStatus === 'in_progress' && previousStatus === 'pending') {
        message.success('首项施工已确认，工单自动进入施工中');
      } else if (result.orderStatus === 'in_progress' && previousStatus === 'ready') {
        message.info('已取消一项施工确认，工单退回施工中');
      }
    }
  };

  const handleCheckAll = () => {
    const undone = order.checklist.filter((item) => !item.done);
    if (undone.length === 0) return;
    let failedError: string | undefined;
    for (const item of undone) {
      const result = toggleChecklist(order.id, item.id);
      if (!result.ok) {
        failedError = result.error;
        break;
      }
    }
    if (failedError) {
      message.error(failedError);
      return;
    }
    message.success('全部施工项已确认完成，工单已转为待交付');
  };

  const primaryLabel =
    order.status === 'pending'
      ? '开始施工'
      : order.status === 'in_progress'
        ? '完成施工，转待交付'
        : order.status === 'ready'
          ? '交付完成'
          : '';

  const flowSteps: Array<{ status: OrderStatus; label: string; time?: string }> = [
    { status: 'pending', label: '开单', time: formatMonthDayTime(order.createdAt) },
    { status: 'in_progress', label: '施工中', time: eventFor('in_progress') ? formatMonthDayTime(eventFor('in_progress')!.at) : undefined },
    { status: 'ready', label: '待交付', time: eventFor('ready') ? formatMonthDayTime(eventFor('ready')!.at) : undefined },
    { status: 'completed', label: '已完成', time: order.completedAt ? formatMonthDayTime(order.completedAt) : undefined },
  ];

  return (
    <div className="page page--order-detail">
      <Link to="/orders" className="back-link">
        <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" /> 返回服务工单
      </Link>

      <section className="order-head card" aria-label="工单概要">
        <div className="order-head__grid" aria-hidden="true" />
        <div className="order-head__bar">
          <div className="order-head__id">
            <span className="mono">{order.id}</span>
            <StatusChip label={meta.label} tone={meta.tone} en={meta.en} />
          </div>
          <div className="order-head__bar-actions">
            {member ? (
              <Link to={`/members/${member.id}`} className="btn btn--ghost btn--sm">
                <UserRound size={15} strokeWidth={2.1} aria-hidden="true" /> 会员档案
              </Link>
            ) : null}
            {order.status === 'pending' ? (
              <button type="button" className="btn btn--soft btn--sm btn--danger-text" onClick={handleCancel}>
                取消订单
              </button>
            ) : null}
          </div>
        </div>

        <div className="order-head__main">
          <div className="order-head__title">
            <span className="eyebrow mono">WORK ORDER · 服务工单</span>
            <h1>{order.packageName}</h1>
            <p>
              {member?.name ?? '会员'} · {vehicle ? `${BRANDS[vehicle.brand].label} ${vehicle.model}` : '车辆'} · {vehicle?.plate ?? '未登记车牌'}
            </p>
          </div>
          <div className="order-head__action">
            {primaryLabel ? (
              <button type="button" className="btn btn--primary btn--lg" onClick={handlePrimaryAction} data-testid="order-primary-action">
                {order.status === 'pending' ? <Zap size={17} strokeWidth={2.2} aria-hidden="true" /> : null}
                {order.status === 'in_progress' ? <CheckCircle2 size={17} strokeWidth={2.2} aria-hidden="true" /> : null}
                {order.status === 'ready' ? <Check size={17} strokeWidth={2.4} aria-hidden="true" /> : null}
                {primaryLabel}
              </button>
            ) : order.status === 'completed' ? (
              <span className="order-complete-stamp">
                <CheckCircle2 size={18} strokeWidth={2.2} aria-hidden="true" /> 已交付 · 服务归档
              </span>
            ) : (
              <span className="order-void-stamp">订单已取消</span>
            )}
          </div>
        </div>

        {order.status === 'cancelled' ? (
          <div className="order-void-banner" role="status">
            <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
            <span>
              本单已取消{order.paymentMethod === 'balance' ? `，会员储值 ${formatMoney(order.amount)} 已原路退回` : ''}，积分奖励已同步扣回。
            </span>
          </div>
        ) : (
          <ol className="order-stepper" aria-label="工单进度">
            {flowSteps.map((step, index) => {
              const stepIndex = ORDER_FLOW.indexOf(step.status);
              const done = currentFlowIndex > stepIndex;
              const current = currentFlowIndex === stepIndex;
              const tone = STATUS_TONE_CLASS[step.status];
              return (
                <li
                  key={step.status}
                  className={`order-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
                  aria-current={current ? 'step' : undefined}
                >
                  <span className={`order-step__dot tone--${tone}`} aria-hidden="true">
                    {done ? <Check size={12} strokeWidth={2.6} /> : <span>{index + 1}</span>}
                  </span>
                  <span className="order-step__text">
                    <strong>{step.label}</strong>
                    <span className="num">{step.time ?? '—'}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        <dl className="order-head__facts">
          <div>
            <dt>施工技师</dt>
            <dd>{order.technicianName}</dd>
          </div>
          <div>
            <dt>开单时间</dt>
            <dd className="num">{formatDateTime(order.createdAt)}</dd>
          </div>
          <div>
            <dt>收款方式</dt>
            <dd>{payment.label}</dd>
          </div>
          <div>
            <dt>实收金额</dt>
            <dd className="num">{formatMoney(order.amount)}</dd>
          </div>
        </dl>
      </section>

      <div className="order-layout">
        <div className="order-main">
          <section className="card card--pad order-checklist-card">
            <SectionHead
              kicker="CHECKLIST · 施工清单"
              title={`施工进度 ${progress.done}/${progress.total}`}
              subtitle={
                order.status === 'completed'
                  ? '工单已交付归档，施工项不可再修改。'
                  : order.status === 'cancelled'
                    ? '工单已取消，施工项已锁定。'
                    : '点击施工项即可确认完成；全部完成后工单自动转为待交付。'
              }
              action={
                editable && progress.done < progress.total ? (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={handleCheckAll}>
                    <CheckCircle2 size={15} strokeWidth={2.1} aria-hidden="true" /> 全部勾选
                  </button>
                ) : null
              }
            />
            <div className="check-progress">
              <ProgressBar
                value={progressPercent}
                tone={order.status === 'ready' || order.status === 'completed' ? 'green' : 'ink'}
                label="施工清单完成进度"
              />
              <span className="num">{progressPercent}%</span>
            </div>
            <div className="check-list" role="group" aria-label="施工项目清单">
              {order.checklist.map((item, index) => {
                const locked = !editable;
                const disabled = order.status === 'completed' || order.status === 'cancelled';
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={item.done}
                    className={`check-item ${item.done ? 'is-done' : ''} ${locked ? 'is-locked' : ''}`}
                    onClick={() => handleToggleItem(item.id)}
                    disabled={disabled}
                    data-testid="check-item"
                    data-item-id={item.id}
                  >
                    <span className="check-item__box" aria-hidden="true">
                      {item.done ? <Check size={14} strokeWidth={2.8} /> : <span className="mono">{String(index + 1).padStart(2, '0')}</span>}
                    </span>
                    <span className="check-item__label">{item.label}</span>
                    <span className="check-item__meta num">
                      {item.done && item.doneAt ? formatTime(item.doneAt) : editable ? '点击确认' : '未完成'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card card--pad">
            <SectionHead
              kicker="TIMELINE · 状态轨迹"
              title="工单动态"
              subtitle="记录开单、施工、终检与交付的每一步时间节点。"
            />
            <ol className="event-list">
              {[...order.events].reverse().map((event, index) => {
                const eventMeta = ORDER_STATUS_META[event.status];
                return (
                  <li key={`${event.status}-${event.at}-${index}`} className={`event-item ${index === 0 ? 'is-latest' : ''}`}>
                    <span className={`event-item__dot tone--${eventMeta.tone}`} aria-hidden="true" />
                    <div className="event-item__body">
                      <div className="event-item__head">
                        <strong>{eventMeta.label}</strong>
                        <span className="num">{formatDateTime(event.at)}</span>
                      </div>
                      <p>{event.note}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {order.notes ? (
            <section className="card card--pad order-notes">
              <span className="eyebrow mono">SERVICE NOTE · 施工备注</span>
              <p>{order.notes}</p>
            </section>
          ) : null}
        </div>

        <aside className="order-side">
          <section className="card card--pad order-settle" aria-label="结算信息">
            <SectionHead kicker="SETTLEMENT · 结算" title="费用与收款" />
            <dl className="settle-rows">
              <div>
                <dt>套餐会员价</dt>
                <dd className="num">{formatMoney(order.listAmount)}</dd>
              </div>
              <div>
                <dt>门店原价</dt>
                <dd className="num settle-rows__muted">{formatMoney(order.originalAmount)}</dd>
              </div>
              <div>
                <dt>优惠减免</dt>
                <dd className="num">-{formatMoney(order.discount)}</dd>
              </div>
              <div className="settle-rows__total">
                <dt>实收金额</dt>
                <dd className="num">{formatMoney(order.amount)}</dd>
              </div>
              <div>
                <dt>支付方式</dt>
                <dd>
                  {payment.label}
                  {order.paid ? <span className="settle-paid">已收款</span> : <span className="settle-refund">已退款</span>}
                </dd>
              </div>
              <div>
                <dt>积分奖励</dt>
                <dd className="num">{order.paid ? `+${order.pointsEarned}` : '已扣回'}</dd>
              </div>
            </dl>
            <div className="settle-foot">
              <Wallet size={15} strokeWidth={2} aria-hidden="true" />
              <span>开单即完成收款；取消待接车订单时储值原路退回。</span>
            </div>
          </section>

          {member ? (
            <section className="card card--pad order-customer" aria-label="车主信息">
              <SectionHead kicker="CUSTOMER · 车主" title="车主与车辆" />
              <div className="order-customer__person">
                <span className="avatar avatar--md avatar--ink">{monogram(member.name)}</span>
                <div>
                  <div className="order-customer__name">
                    <strong>{member.name}</strong>
                    <TierBadge tier={member.tier} />
                  </div>
                  <a href={`tel:${member.phone}`} className="order-customer__phone">
                    <Phone size={13} strokeWidth={2} aria-hidden="true" /> {formatPhone(member.phone)}
                  </a>
                </div>
              </div>
              {vehicle ? (
                <div className="order-customer__vehicle">
                  <BrandTag brand={vehicle.brand} />
                  <div>
                    <strong>{vehicle.model}</strong>
                    <span className="mono">{vehicle.plate} · {formatMileage(vehicle.mileage)}</span>
                  </div>
                </div>
              ) : null}
              {vehicle?.tesla && teslaStatus ? (
                <div className="order-tesla-snapshot">
                  <div className="order-tesla-snapshot__title">
                    <span className="mono">TESLA HEALTH</span>
                    <StatusChip
                      label={teslaStatus.label}
                      tone={teslaStatus.level === 'critical' ? 'red' : teslaStatus.level === 'attention' ? 'amber' : 'green'}
                    />
                  </div>
                  <div className="order-tesla-snapshot__body">
                    <SohRing
                      value={vehicle.tesla.batterySoh}
                      level={teslaStatus.level === 'critical' ? 'danger' : teslaStatus.level === 'attention' ? 'warn' : 'ok'}
                      size={66}
                      label="SOH"
                    />
                    <div className="order-tesla-snapshot__metrics">
                      <div>
                        <span>表显满电</span>
                        <strong className="num">{vehicle.tesla.rangeKm} km</strong>
                      </div>
                      <div>
                        <span>单体压差</span>
                        <strong className={`num ${vehicle.tesla.cellDeltaMv > 30 ? 'is-danger' : ''}`}>{vehicle.tesla.cellDeltaMv} mV</strong>
                      </div>
                      <div>
                        <span>四轮胎压</span>
                        <strong className="num">{vehicle.tesla.tirePressure.map((v) => v.toFixed(1)).join('/')}</strong>
                      </div>
                      <div>
                        <span>健康提醒</span>
                        <strong className="num">{teslaAlerts.length} 项</strong>
                      </div>
                    </div>
                  </div>
                  <Link to={`/members/${member.id}`} className="btn btn--ghost btn--block btn--sm">
                    查看完整特斯拉档案 <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
              <Link to={`/members/${member.id}`} className="btn btn--ghost btn--block">
                打开会员档案 <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </Link>
            </section>
          ) : null}

          {member ? (
            <section className="card card--pad order-quick-links">
              <Link to={`/members/${member.id}`} className="text-link">
                <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" /> 会员档案与资产
              </Link>
              <Link to="/appointments" className="text-link">
                <CalendarDays size={15} strokeWidth={2} aria-hidden="true" /> 预约日程
              </Link>
              <button type="button" className="text-link text-link--plain" onClick={() => navigate('/orders')}>
                <ClipboardList size={15} strokeWidth={2} aria-hidden="true" /> 返回工单看板
              </button>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
