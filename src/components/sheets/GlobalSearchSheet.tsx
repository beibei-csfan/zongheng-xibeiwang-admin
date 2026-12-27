import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Package,
  Search,
  UserRound,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BRANDS } from '../../config/domainMeta';
import { useAdmin } from '../../store/AdminStore';
import { searchGlobal } from '../../store/selectors';
import { formatMoney, formatPhone, monogram } from '../../utils/format';
import { TierBadge } from '../ui/Badges';
import { Sheet } from '../ui/Sheet';

interface GlobalSearchSheetProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_LINKS = [
  { to: '/', label: '工作台', desc: '今日经营与待办', icon: LayoutDashboard },
  { to: '/tesla', label: '特斯拉专修', desc: '三电健康与专修看板', icon: Zap },
  { to: '/orders', label: '工单看板', desc: '施工进度与交付', icon: ClipboardList },
  { to: '/packages', label: '套餐中心', desc: '养护套餐与开单', icon: Package },
];

const QUICK_QUERIES = ['陈屿', '京AD·58217', '江砚', 'WO-0049', '热管理'];

export function GlobalSearchSheet({ open, onClose }: GlobalSearchSheetProps) {
  const { state } = useAdmin();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const results = searchGlobal(state, query);
  const hasQuery = query.trim().length > 0;
  const totalResults = results.members.length + results.orders.length + results.packages.length;

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <Sheet open={open} onClose={onClose} title="全局搜索" kicker="SEARCH · 会员 / 车辆 / 工单 / 套餐" size="lg">
      <div className="search-box">
        <Search size={18} strokeWidth={2} aria-hidden="true" />
        <input
          id="global-search-input"
          className="search-box__input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="输入姓名、手机号、车牌、工单号或套餐关键词"
          autoComplete="off"
          autoFocus
          aria-label="搜索会员、车辆、工单或套餐"
        />
        <kbd className="search-box__kbd mono">ESC</kbd>
      </div>

      {!hasQuery ? (
        <div className="search-empty">
          <div className="search-block">
            <span className="search-block__label mono">QUICK SEARCH</span>
            <div className="chip-row">
              {QUICK_QUERIES.map((item) => (
                <button key={item} type="button" className="filter-chip" onClick={() => setQuery(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="search-block">
            <span className="search-block__label mono">JUMP TO</span>
            <div className="search-quick-grid">
              {QUICK_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <button key={link.to} type="button" className="search-quick" onClick={() => go(link.to)}>
                    <span className="search-quick__icon">
                      <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <span className="search-quick__text">
                      <strong>{link.label}</strong>
                      <span>{link.desc}</span>
                    </span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : totalResults === 0 ? (
        <div className="search-no-result">
          <Search size={24} strokeWidth={1.6} aria-hidden="true" />
          <strong>没有找到“{query.trim()}”</strong>
          <p>可尝试输入会员姓名、车牌后 5 位、工单号（如 WO-0049）或套餐关键词。</p>
        </div>
      ) : (
        <div className="search-results">
          {results.members.length > 0 ? (
            <section className="search-group" aria-label="会员搜索结果">
              <span className="search-block__label mono">MEMBERS · 会员</span>
              {results.members.map(({ member, vehicle }) => (
                <button
                  key={member.id}
                  type="button"
                  className="search-result"
                  onClick={() => go(`/members/${member.id}`)}
                >
                  <span className="avatar avatar--sm">{monogram(member.name)}</span>
                  <span className="search-result__main">
                    <strong>
                      {member.name}
                      <TierBadge tier={member.tier} soft />
                    </strong>
                    <span>
                      {formatPhone(member.phone)}
                      {vehicle ? ` · ${BRANDS[vehicle.brand].label} ${vehicle.model} · ${vehicle.plate}` : ''}
                    </span>
                  </span>
                  <ChevronRightIcon />
                </button>
              ))}
            </section>
          ) : null}

          {results.orders.length > 0 ? (
            <section className="search-group" aria-label="工单搜索结果">
              <span className="search-block__label mono">ORDERS · 工单</span>
              {results.orders.map(({ order, member, vehicle }) => (
                <button
                  key={order.id}
                  type="button"
                  className="search-result"
                  onClick={() => go(`/orders/${order.id}`)}
                >
                  <span className="search-result__icon">
                    <ClipboardList size={18} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="search-result__main">
                    <strong>
                      {order.packageName}
                      <span className="search-result__code mono">{order.id}</span>
                    </strong>
                    <span>
                      {member?.name ?? '会员'} · {vehicle?.plate ?? '车辆'} · {formatMoney(order.amount)}
                    </span>
                  </span>
                  <ChevronRightIcon />
                </button>
              ))}
            </section>
          ) : null}

          {results.packages.length > 0 ? (
            <section className="search-group" aria-label="套餐搜索结果">
              <span className="search-block__label mono">PACKAGES · 套餐</span>
              {results.packages.map((pkg) => (
                <button key={pkg.id} type="button" className="search-result" onClick={() => go('/packages')}>
                  <span className="search-result__icon">
                    <Package size={18} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="search-result__main">
                    <strong>{pkg.name}</strong>
                    <span>
                      {pkg.subtitle} · 会员价 {formatMoney(pkg.price)}
                    </span>
                  </span>
                  <ChevronRightIcon />
                </button>
              ))}
            </section>
          ) : null}
        </div>
      )}

      <div className="search-footnote">
        <span>
          <CalendarDays size={14} aria-hidden="true" /> 支持姓名 / 手机号 / 车牌 / 工单号
        </span>
        <span>
          <UserRound size={14} aria-hidden="true" /> 当前身份：何金良 · 超管店长
        </span>
      </div>
    </Sheet>
  );
}

function ChevronRightIcon() {
  return <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" className="search-result__arrow" />;
}
