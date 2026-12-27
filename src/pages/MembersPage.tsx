import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronRight,
  Plus,
  Search,
  SearchX,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import { BRAND_ORDER, BRANDS, TIERS, TIER_ORDER } from '../config/domainMeta';
import { MemberFormSheet } from '../components/sheets/MemberFormSheet';
import { BrandTag, TierBadge } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { SelectWrap } from '../components/ui/FormField';
import { useAdmin } from '../store/AdminStore';
import { getMemberVehicles, getTeslaFleet } from '../store/selectors';
import type { Brand, MemberTier } from '../types/domain';
import { formatDateKeyShort, formatRelativeDay } from '../utils/date';
import { formatMoney, formatNumber, formatPhone, monogram } from '../utils/format';
import { getTeslaStatus } from '../utils/tesla';

export function MembersPage() {
  const { state } = useAdmin();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<'all' | Brand>('all');
  const [tierFilter, setTierFilter] = useState<'all' | MemberTier>('all');
  const [addOpen, setAddOpen] = useState(false);
  const now = new Date();

  const teslaLookup = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getTeslaStatus>>();
    for (const row of getTeslaFleet(state)) {
      map.set(row.vehicle.id, row.status);
    }
    return map;
  }, [state]);

  const stats = useMemo(() => {
    const totalBalance = state.members.reduce((sum, member) => sum + member.balance, 0);
    const blackGold = state.members.filter((member) => member.tier === 'black' || member.tier === 'gold').length;
    const teslaOwners = state.vehicles.filter((vehicle) => vehicle.brand === 'tesla').length;
    return { totalBalance, blackGold, teslaOwners };
  }, [state.members, state.vehicles]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const compact = keyword.replace(/[\s·.\-]/g, '');
    const matches = (text: string) =>
      text.toLowerCase().includes(keyword) || text.toLowerCase().replace(/[\s·.\-]/g, '').includes(compact);
    return state.members
      .map((member) => {
        const vehicles = getMemberVehicles(state, member.id);
        return { member, vehicles, primaryVehicle: vehicles[0] };
      })
      .filter(({ member, vehicles }) => {
        if (member.tier !== tierFilter && tierFilter !== 'all') return false;
        if (brandFilter !== 'all' && !vehicles.some((vehicle) => vehicle.brand === brandFilter)) return false;
        if (!keyword) return true;
        return (
          matches(member.name) ||
          matches(member.phone) ||
          matches(member.tags.join(' ')) ||
          vehicles.some((vehicle) => matches(vehicle.plate) || matches(vehicle.model))
        );
      })
      .sort((a, b) => TIERS[b.member.tier].order - TIERS[a.member.tier].order || a.member.name.localeCompare(b.member.name, 'zh-CN'));
  }, [state, query, brandFilter, tierFilter]);

  const hasFilter = query.trim().length > 0 || brandFilter !== 'all' || tierFilter !== 'all';
  const resetFilters = () => {
    setQuery('');
    setBrandFilter('all');
    setTierFilter('all');
  };

  return (
    <div className="page page--members">
      <header className="page-head">
        <div className="page-head__main">
          <span className="eyebrow mono">MEMBERS · 客户资产</span>
          <h1 className="page-title">会员档案</h1>
          <p className="page-sub">
            共 {state.members.length} 位会员 · <span className="nowrap">{stats.teslaOwners} 位特斯拉车主</span> ·{' '}
            <span className="nowrap">储值 {formatMoney(stats.totalBalance)}</span>
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--primary" onClick={() => setAddOpen(true)}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" /> 新增会员
          </button>
        </div>
      </header>

      <div className="stats-strip" aria-label="会员概览">
        <div className="stat-card">
          <span className="stat-card__label">会员总数</span>
          <strong className="num">{state.members.length}</strong>
          <span className="stat-card__meta">黑金会员 {stats.blackGold} 位</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">会员储值余额</span>
          <strong className="num">{formatMoney(stats.totalBalance)}</strong>
          <span className="stat-card__meta">储值开单可抵扣</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">特斯拉车主</span>
          <strong className="num">{stats.teslaOwners}</strong>
          <span className="stat-card__meta">三电健康已建档</span>
        </div>
      </div>

      <section className="member-toolbar" aria-label="会员筛选">
        <div className="search-input">
          <Search size={18} strokeWidth={2} aria-hidden="true" />
          <input
            id="member-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索姓名、手机号、车牌或车型"
            aria-label="搜索会员姓名、手机号、车牌或车型"
          />
          {query ? (
            <button type="button" className="search-input__clear" onClick={() => setQuery('')} aria-label="清空搜索">
              <X size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="chip-row" role="group" aria-label="按品牌筛选">
          <button
            type="button"
            className={`filter-chip ${brandFilter === 'all' ? 'is-active' : ''}`}
            aria-pressed={brandFilter === 'all'}
            onClick={() => setBrandFilter('all')}
          >
            全部品牌
          </button>
          {BRAND_ORDER.map((brand) => (
            <button
              key={brand}
              type="button"
              className={`filter-chip ${brandFilter === brand ? 'is-active' : ''}`}
              aria-pressed={brandFilter === brand}
              onClick={() => setBrandFilter(brand)}
            >
              {BRANDS[brand].label}
              <span className="filter-chip__count num">
                {state.vehicles.filter((vehicle) => vehicle.brand === brand).length}
              </span>
            </button>
          ))}
        </div>

        <div className="member-toolbar__meta">
          <span className="result-count">
            找到 <strong className="num">{filtered.length}</strong> 位会员
            {hasFilter ? '（已应用筛选）' : ''}
          </span>
          <div className="member-toolbar__filters">
            <label className="sr-only" htmlFor="member-tier-filter">
              按会员等级筛选
            </label>
            <SelectWrap>
              <select
                id="member-tier-filter"
                className="input select select--compact"
                value={tierFilter}
                onChange={(event) => setTierFilter(event.target.value as 'all' | MemberTier)}
              >
                <option value="all">全部等级</option>
                {TIER_ORDER.map((tier) => (
                  <option key={tier} value={tier}>
                    {TIERS[tier].label}
                  </option>
                ))}
              </select>
            </SelectWrap>
            {hasFilter ? (
              <button type="button" className="text-link text-link--plain" onClick={resetFilters}>
                清除筛选
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="card card--pad">
          <EmptyState
            icon={hasFilter ? SearchX : Users}
            title={hasFilter ? '没有找到匹配的会员' : '还没有会员档案'}
            description={
              hasFilter
                ? '试试更短的关键词，或清除品牌与等级筛选后重新查找。'
                : '为第一位到店车主建档，同步录入车辆与特斯拉三电基线。'
            }
            action={
              hasFilter ? (
                <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                  清除全部筛选
                </button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => setAddOpen(true)}>
                  <Plus size={16} strokeWidth={2.4} aria-hidden="true" /> 新增会员
                </button>
              )
            }
          />
        </div>
      ) : (
        <div className="member-grid">
          {filtered.map(({ member, vehicles, primaryVehicle }) => {
            const teslaVehicle = vehicles.find((vehicle) => vehicle.brand === 'tesla');
            const teslaStatus = teslaVehicle ? teslaLookup.get(teslaVehicle.id) : undefined;
            const topAlert = teslaStatus?.alerts[0];
            return (
              <Link
                key={member.id}
                to={`/members/${member.id}`}
                className="member-card"
                data-testid="member-card"
                data-member-id={member.id}
                aria-label={`查看会员 ${member.name} 的档案`}
              >
                <div className="member-card__top">
                  <span className="avatar avatar--lg avatar--ink">{monogram(member.name)}</span>
                  <div className="member-card__identity">
                    <div className="member-card__name-row">
                      <strong>{member.name}</strong>
                      <TierBadge tier={member.tier} />
                    </div>
                    <span className="member-card__phone">{formatPhone(member.phone)}</span>
                  </div>
                  <ChevronRight size={18} strokeWidth={2} className="member-card__arrow" aria-hidden="true" />
                </div>

                <div className="member-card__vehicle">
                  {primaryVehicle ? (
                    <>
                      <BrandTag brand={primaryVehicle.brand} />
                      <div className="member-card__vehicle-text">
                        <strong>{primaryVehicle.model}</strong>
                        <span className="mono">{primaryVehicle.plate}</span>
                      </div>
                      {vehicles.length > 1 ? <span className="member-card__more">+{vehicles.length - 1} 台</span> : null}
                    </>
                  ) : (
                    <span className="member-card__vehicle-empty">暂未登记车辆</span>
                  )}
                </div>

                {teslaVehicle && teslaStatus ? (
                  <div className={`member-card__tesla ${topAlert ? (topAlert.level === 'danger' ? 'is-danger' : 'is-warn') : 'is-ok'}`}>
                    <span className="member-card__tesla-badge mono">TESLA</span>
                    {topAlert ? (
                      <>
                        <TriangleAlert size={14} strokeWidth={2.2} aria-hidden="true" />
                        <span>{topAlert.title}</span>
                        {teslaStatus.alerts.length > 1 ? <em>+{teslaStatus.alerts.length - 1}</em> : null}
                      </>
                    ) : (
                      <>
                        <span className="tone-dot tone--green" aria-hidden="true" />
                        <span>
                          SOH {teslaVehicle.tesla?.batterySoh.toFixed(1)}% · 六维健康
                        </span>
                      </>
                    )}
                  </div>
                ) : null}

                <div className="member-card__metrics">
                  <div>
                    <span>储值余额</span>
                    <strong className="num">{formatMoney(member.balance)}</strong>
                  </div>
                  <div>
                    <span>会员积分</span>
                    <strong className="num">{formatNumber(member.points)}</strong>
                  </div>
                  <div>
                    <span>下次养护</span>
                    <strong className="num">
                      {primaryVehicle ? formatRelativeDay(primaryVehicle.nextServiceDate, now) : '—'}
                    </strong>
                  </div>
                </div>

                <div className="member-card__foot">
                  <div className="member-card__tags">
                    {member.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="mini-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="member-card__next">
                    {primaryVehicle ? `下次：${primaryVehicle.nextServiceNote}` : `档案号 ${member.id}`}
                    {primaryVehicle ? <span className="member-card__date"> · {formatDateKeyShort(primaryVehicle.nextServiceDate)}</span> : null}
                    <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <MemberFormSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        mode="create"
        onCreated={(memberId) => {
          if (memberId) navigate(`/members/${memberId}`);
        }}
      />
    </div>
  );
}
