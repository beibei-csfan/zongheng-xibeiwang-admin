import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, ClipboardList, Plus, Search, SearchX, X } from 'lucide-react';
import {
  BRANDS,
  ORDER_FLOW,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
} from '../config/domainMeta';
import { ProgressBar } from '../components/charts/Charts';
import { CreateOrderSheet } from '../components/sheets/CreateOrderSheet';
import { StatusChip } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { ServiceNav } from '../components/ui/ServiceNav';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useAdmin } from '../store/AdminStore';
import {
  getMemberById,
  getOrderProgress,
  getVehicleById,
} from '../store/selectors';
import type { Order, OrderStatus } from '../types/domain';
import { formatMonthDayTime } from '../utils/date';
import { formatMoney } from '../utils/format';

const STATUS_FILTERS: Array<'all' | OrderStatus> = [
  'all',
  'pending',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
];

function statusLabel(filter: 'all' | OrderStatus): string {
  return filter === 'all' ? '全部' : ORDER_STATUS_META[filter].label;
}

export function OrdersPage() {
  const { state } = useAdmin();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery('(min-width: 1120px)');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  const sortedOrders = useMemo(
    () =>
      [...state.orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [state.orders],
  );

  const searchedOrders = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return sortedOrders;
    const compact = keyword.replace(/[\s·.\-]/g, '');
    const matches = (text: string) =>
      text.toLowerCase().includes(keyword) || text.toLowerCase().replace(/[\s·.\-]/g, '').includes(compact);
    return sortedOrders.filter((order) => {
      const member = getMemberById(state, order.memberId);
      const vehicle = getVehicleById(state, order.vehicleId);
      return (
        matches(order.id) ||
        matches(order.packageName) ||
        matches(member?.name ?? '') ||
        matches(member?.phone ?? '') ||
        matches(vehicle?.plate ?? '') ||
        matches(order.technicianName)
      );
    });
  }, [sortedOrders, query, state]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: state.orders.length };
    for (const order of state.orders) {
      map[order.status] = (map[order.status] ?? 0) + 1;
    }
    return map;
  }, [state.orders]);

  const mobileOrders = useMemo(
    () =>
      statusFilter === 'all'
        ? searchedOrders
        : searchedOrders.filter((order) => order.status === statusFilter),
    [searchedOrders, statusFilter],
  );

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setVisibleCount(12);
  };

  const hasFilter = query.trim().length > 0 || statusFilter !== 'all';

  return (
    <div className="page page--orders">
      <header className="page-head">
        <div className="page-head__main">
          <span className="eyebrow mono">SERVICE BOARD · 施工与交付</span>
          <h1 className="page-title">服务工单</h1>
          <p className="page-sub">
            共 {state.orders.length} 单 · <span className="nowrap">在店 {counts.pending ?? 0} 待接车</span> ·{' '}
            <span className="nowrap">{counts.in_progress ?? 0} 施工中</span> ·{' '}
            <span className="nowrap">{counts.ready ?? 0} 待交付</span>
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--primary" onClick={() => setCreateOpen(true)}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" /> 开单
          </button>
        </div>
      </header>

      <ServiceNav />

      <section className="orders-toolbar" aria-label="工单筛选">
        <div className="search-input">
          <Search size={18} strokeWidth={2} aria-hidden="true" />
          <input
            id="order-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setVisibleCount(12);
            }}
            placeholder="搜索工单号、会员、车牌、套餐或技师"
            aria-label="搜索工单号、会员、车牌、套餐或技师"
          />
          {query ? (
            <button type="button" className="search-input__clear" onClick={() => setQuery('')} aria-label="清空搜索">
              <X size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {!isDesktop ? (
          <div className="chip-row" role="group" aria-label="按工单状态筛选">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`filter-chip ${statusFilter === filter ? 'is-active' : ''}`}
                aria-pressed={statusFilter === filter}
                onClick={() => {
                  setStatusFilter(filter);
                  setVisibleCount(12);
                }}
              >
                {statusLabel(filter)}
                <span className="filter-chip__count num">{counts[filter] ?? 0}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="orders-toolbar__meta">
            <span className="result-count">
              找到 <strong className="num">{searchedOrders.length}</strong> 张工单
            </span>
            {hasFilter ? (
              <button type="button" className="text-link text-link--plain" onClick={resetFilters}>
                清除筛选
              </button>
            ) : null}
          </div>
        )}
      </section>

      {isDesktop ? (
        searchedOrders.length === 0 ? (
          <div className="card card--pad">
            <EmptyState
              icon={SearchX}
              title="没有找到匹配的工单"
              description="尝试输入工单号后四位、会员姓名或车牌后五位。"
              action={
                <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                  清除搜索
                </button>
              }
            />
          </div>
        ) : (
          <div className="kanban">
            {ORDER_FLOW.map((status) => {
              const columnOrders = searchedOrders.filter((order) => order.status === status);
              const visible = status === 'completed' ? columnOrders.slice(0, 8) : columnOrders;
              const meta = ORDER_STATUS_META[status];
              return (
                <section key={status} className={`kanban-col kanban-col--${status}`} aria-labelledby={`kanban-${status}`}>
                  <header className="kanban-col__head">
                    <div>
                      <span className="kanban-col__kicker mono">{meta.en}</span>
                      <h2 id={`kanban-${status}`}>
                        <span className={`kanban-col__dot tone--${meta.tone}`} aria-hidden="true" />
                        {meta.label}
                      </h2>
                    </div>
                    <span className="kanban-col__count num">{columnOrders.length}</span>
                  </header>
                  <p className="kanban-col__desc">{meta.description}</p>
                  <div className="kanban-col__list">
                    {visible.map((order) => (
                      <OrderCard key={order.id} order={order} />
                    ))}
                    {visible.length === 0 ? (
                      <div className="kanban-col__empty">暂无工单</div>
                    ) : null}
                    {status === 'completed' && columnOrders.length > visible.length ? (
                      <p className="kanban-col__more">
                        仅显示最近 {visible.length} 单，共 {columnOrders.length} 单已完成
                      </p>
                    ) : null}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : mobileOrders.length === 0 ? (
        <div className="card card--pad">
          <EmptyState
            icon={hasFilter ? SearchX : ClipboardList}
            title={hasFilter ? '没有找到匹配的工单' : '暂无工单'}
            description={
              hasFilter
                ? '调整搜索关键词或状态筛选后再试，也可以直接清除全部筛选。'
                : '点击“开单”为会员选择套餐，创建第一张服务工单。'
            }
            action={
              hasFilter ? (
                <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                  清除全部筛选
                </button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => setCreateOpen(true)}>
                  <Plus size={16} strokeWidth={2.4} aria-hidden="true" /> 开单
                </button>
              )
            }
          />
        </div>
      ) : (
        <div className="orders-mobile">
          <div className="orders-mobile__meta">
            <span className="result-count">
              {statusLabel(statusFilter)} · 共 <strong className="num">{mobileOrders.length}</strong> 单
            </span>
            {hasFilter ? (
              <button type="button" className="text-link text-link--plain" onClick={resetFilters}>
                清除筛选
              </button>
            ) : null}
          </div>
          <div className="orders-list">
            {mobileOrders.slice(0, visibleCount).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
          {mobileOrders.length > visibleCount ? (
            <button
              type="button"
              className="btn btn--ghost btn--block load-more"
              onClick={() => setVisibleCount((count) => count + 12)}
            >
              显示更多工单（剩余 {mobileOrders.length - visibleCount}）
            </button>
          ) : null}
        </div>
      )}

      <CreateOrderSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={({ orderId }) => {
          if (orderId) navigate(`/orders/${orderId}`);
        }}
      />
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const { state } = useAdmin();
  const member = getMemberById(state, order.memberId);
  const vehicle = getVehicleById(state, order.vehicleId);
  const meta = ORDER_STATUS_META[order.status];
  const progress = getOrderProgress(order);
  const brandLabel = vehicle ? BRANDS[vehicle.brand].label : '';
  return (
    <Link to={`/orders/${order.id}`} className="order-card" data-testid="order-card" data-order-id={order.id}>
      <div className="order-card__top">
        <span className="order-card__id mono">{order.id}</span>
        <StatusChip label={meta.label} tone={meta.tone} />
      </div>
      <div className="order-card__title">
        <strong>{order.packageName}</strong>
        <span>{member?.name ?? '会员'} · {brandLabel} {vehicle?.model ?? ''}</span>
      </div>
      <div className="order-card__meta">
        <span className="mono">{vehicle?.plate ?? '未登记车牌'}</span>
        <span>技师 {order.technicianName}</span>
        <span className="num">{formatMonthDayTime(order.createdAt)}</span>
      </div>
      <div className="order-card__progress">
        <ProgressBar
          value={progress.percent}
          tone={order.status === 'ready' || order.status === 'completed' ? 'green' : 'ink'}
          label={`${order.id} 施工进度`}
        />
        <span className="num">{progress.done}/{progress.total}</span>
      </div>
      <div className="order-card__foot">
        <strong className="num">{formatMoney(order.amount)}</strong>
        <span className="order-card__pay">{PAYMENT_METHODS[order.paymentMethod].short}</span>
        <ChevronRight size={16} strokeWidth={2} className="order-card__arrow" aria-hidden="true" />
      </div>
    </Link>
  );
}
