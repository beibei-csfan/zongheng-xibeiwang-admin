import { useMemo, useState } from 'react';
import { App } from 'antd';
import {
  ArrowUpRight,
  Edit3,
  PackageOpen,
  Plus,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import {
  BRANDS,
  PACKAGE_CATEGORIES,
  TIER_ORDER,
} from '../config/domainMeta';
import { CreateOrderSheet } from '../components/sheets/CreateOrderSheet';
import { PackageFormSheet } from '../components/sheets/PackageFormSheet';
import { TeslaCarSilhouette } from '../components/tesla/TeslaWidgets';
import { Switch } from '../components/ui/FormField';
import { EmptyState } from '../components/ui/EmptyState';
import { useAdmin } from '../store/AdminStore';
import { getPackageSales } from '../store/selectors';
import type { PackageCategory, ServicePackage } from '../types/domain';
import { discountRate, formatMoney, formatNumber } from '../utils/format';

type PackageFilter = 'all' | 'tesla' | 'maintenance' | 'detailing' | 'membership';

const FILTERS: Array<{ key: PackageFilter; label: string; match: (pkg: ServicePackage) => boolean }> = [
  { key: 'all', label: '全部套餐', match: () => true },
  {
    key: 'tesla',
    label: '特斯拉专享',
    match: (pkg) => pkg.category === 'tesla_care' || pkg.category === 'tesla_health',
  },
  { key: 'maintenance', label: '品牌精养', match: (pkg) => pkg.category === 'maintenance' },
  { key: 'detailing', label: '漆面美容', match: (pkg) => pkg.category === 'detailing' },
  { key: 'membership', label: '会员储值', match: (pkg) => pkg.category === 'membership' },
];

function brandSummary(pkg: ServicePackage): string {
  if (pkg.brands.length >= 5) return '全品牌通用';
  if (pkg.brands.length === 3 && pkg.brands.includes('bmw') && pkg.brands.includes('mercedes')) {
    return '宝马 / 奔驰 / 大众';
  }
  return pkg.brands.map((brand) => BRANDS[brand].label).join(' / ');
}

export function PackagesPage() {
  const { state, setPackageActive } = useAdmin();
  const { message } = App.useApp();
  const [filter, setFilter] = useState<PackageFilter>('all');
  const [query, setQuery] = useState('');
  const [sellPackageId, setSellPackageId] = useState<string | null>(null);
  const [packageForm, setPackageForm] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    packageId?: string;
  }>({ open: false, mode: 'create' });

  const sales = useMemo(() => getPackageSales(state), [state]);
  const activeCount = state.packages.filter((pkg) => pkg.active).length;
  const totalSold = Object.values(sales).reduce((sum, row) => sum + row.sold, 0);
  const teslaCount = state.packages.filter(
    (pkg) => pkg.category === 'tesla_care' || pkg.category === 'tesla_health',
  ).length;

  const filterDef = FILTERS.find((item) => item.key === filter) ?? FILTERS[0];

  const filteredPackages = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const matchFilter = filterDef?.match ?? (() => true);
    return state.packages
      .filter((pkg) => matchFilter(pkg))
      .filter((pkg) => {
        if (!keyword) return true;
        return (
          pkg.name.toLowerCase().includes(keyword) ||
          pkg.subtitle.toLowerCase().includes(keyword) ||
          (pkg.tag ?? '').toLowerCase().includes(keyword) ||
          pkg.items.some((item) => item.toLowerCase().includes(keyword))
        );
      })
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [state.packages, filter, query, filterDef]);

  const countFor = (key: PackageFilter) => {
    const def = FILTERS.find((item) => item.key === key);
    return def ? state.packages.filter((pkg) => def.match(pkg)).length : 0;
  };

  const handleToggle = (pkg: ServicePackage, next: boolean) => {
    const result = setPackageActive(pkg.id, next);
    if (!result.ok) {
      message.error(result.error ?? '状态更新失败');
      return;
    }
    message.success(next ? `「${pkg.name}」已重新上架` : `「${pkg.name}」已下架，前台不可再售卡`);
  };

  const openCreate = () => {
    setPackageForm({ open: true, mode: 'create' });
  };

  const hasFilter = filter !== 'all' || query.trim().length > 0;

  return (
    <div className="page page--packages">
      <header className="page-head">
        <div className="page-head__main">
          <span className="eyebrow mono">PACKAGES · 养护产品</span>
          <h1 className="page-title">套餐中心</h1>
          <p className="page-sub">
            {activeCount} 个在售套餐 · <span className="nowrap">特斯拉专享 {teslaCount} 个</span> ·{' '}
            <span className="nowrap">覆盖 5 大品牌</span>
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--primary" onClick={openCreate}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" /> 新建套餐
          </button>
        </div>
      </header>

      <section className="packages-hero" aria-labelledby="packages-hero-title">
        <div className="packages-hero__grid" aria-hidden="true" />
        <div className="packages-hero__copy">
          <span className="live-pill live-pill--dark">
            <span className="live-dot" aria-hidden="true" /> TESLA SPECIALIST CARE
          </span>
          <h2 id="packages-hero-title">专业养护，要有数据依据。</h2>
          <p>
            <span>特斯拉不做机油保养：三电、热管理、制动卡钳与座舱空气才是高频刚需。</span>
            <span>其他品牌按原厂标准执行，套餐内容清晰可解释。</span>
          </p>
          <div className="packages-hero__stats">
            <div>
              <span>在售套餐</span>
              <strong className="num">{activeCount}</strong>
            </div>
            <div>
              <span>累计售出</span>
              <strong className="num">{totalSold}<small> 单</small></strong>
            </div>
            <div>
              <span>特斯拉专享</span>
              <strong className="num">{teslaCount}<small> 个</small></strong>
            </div>
          </div>
        </div>
        <div className="packages-hero__visual">
          <TeslaCarSilhouette className="packages-hero__car" />
          <div className="packages-hero__ring" aria-hidden="true">
            <span className="mono">38</span>
            <small>检测点</small>
          </div>
        </div>
      </section>

      <section className="packages-toolbar" aria-label="套餐筛选">
        <div className="chip-row" role="group" aria-label="按套餐类型筛选">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`filter-chip ${filter === item.key ? 'is-active' : ''}`}
              aria-pressed={filter === item.key}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
              <span className="filter-chip__count num">{countFor(item.key)}</span>
            </button>
          ))}
        </div>
        <div className="packages-toolbar__right">
          <div className="search-input search-input--compact">
            <Search size={17} strokeWidth={2} aria-hidden="true" />
            <input
              id="package-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索套餐或服务内容"
              aria-label="搜索套餐或服务内容"
            />
            {query ? (
              <button type="button" className="search-input__clear" onClick={() => setQuery('')} aria-label="清空搜索">
                <X size={14} strokeWidth={2.2} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <span className="result-count">
            共 <strong className="num">{filteredPackages.length}</strong> 个
          </span>
        </div>
      </section>

      {filteredPackages.length === 0 ? (
        <div className="card card--pad">
          <EmptyState
            icon={hasFilter ? SearchX : PackageOpen}
            title="没有找到匹配的套餐"
            description="试试其他分类或更短的关键词；也可以新建一个专属套餐并立即上架。"
            action={
              <div className="empty-state__actions">
                {hasFilter ? (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setFilter('all');
                      setQuery('');
                    }}
                  >
                    清除筛选
                  </button>
                ) : null}
                <button type="button" className="btn btn--primary" onClick={openCreate}>
                  <Plus size={16} strokeWidth={2.4} aria-hidden="true" /> 新建套餐
                </button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="package-grid">
          {filteredPackages.map((pkg) => {
            const pkgSales = sales[pkg.id] ?? { sold: 0, revenue: 0 };
            const categoryMeta = PACKAGE_CATEGORIES[pkg.category as PackageCategory];
            const save = pkg.originalPrice - pkg.price;
            const rate = discountRate(pkg.originalPrice, pkg.price);
            const isFeatured = Boolean(pkg.featured);
            return (
              <article
                key={pkg.id}
                className={`pkg-card ${isFeatured ? 'pkg-card--featured' : ''} ${pkg.active ? '' : 'pkg-card--inactive'}`}
                data-testid="package-card"
                data-package-id={pkg.id}
              >
                <div className="pkg-card__grid" aria-hidden="true" />
                <div className="pkg-card__top">
                  <span className="eyebrow mono">
                    {categoryMeta.en} · {categoryMeta.label}
                  </span>
                  <div className="pkg-card__badges">
                    {pkg.tag ? <span className="mini-tag mini-tag--accent">{pkg.tag}</span> : null}
                    {!pkg.active ? <span className="mini-tag mini-tag--muted">已下架</span> : null}
                  </div>
                </div>

                <div className="pkg-card__title-row">
                  <h3>{pkg.name}</h3>
                  {isFeatured ? <span className="pkg-card__crown mono">FLAGSHIP</span> : null}
                </div>
                <p className="pkg-card__subtitle">{pkg.subtitle}</p>
                <div className="pkg-card__scope">
                  <span className="mono">适用</span> {brandSummary(pkg)}
                  {pkg.validDays ? <span className="pkg-card__valid">· 有效期 {pkg.validDays} 天</span> : null}
                </div>

                <div className="pkg-card__price-row">
                  <div className="pkg-card__price">
                    <span>会员价</span>
                    <strong className="num">{formatMoney(pkg.price)}</strong>
                    <span className="pkg-card__original num">{formatMoney(pkg.originalPrice)}</span>
                  </div>
                  {save > 0 ? (
                    <span className="pkg-card__save num">
                      省 {formatMoney(save)} {rate > 0 ? `· ${rate}% OFF` : ''}
                    </span>
                  ) : null}
                </div>

                <ul className="pkg-card__items">
                  {pkg.items.slice(0, isFeatured ? 5 : 4).map((item) => (
                    <li key={item}>
                      <span className="pkg-card__tick" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                  {pkg.items.length > (isFeatured ? 5 : 4) ? (
                    <li className="pkg-card__more">另有 {pkg.items.length - (isFeatured ? 5 : 4)} 项服务内容</li>
                  ) : null}
                </ul>

                <div className="pkg-card__sales">
                  <span>
                    已售 <strong className="num">{pkgSales.sold}</strong> 单
                  </span>
                  <span>
                    累计 <strong className="num">{formatMoney(pkgSales.revenue)}</strong>
                  </span>
                  <span className="pkg-card__sales-tier">
                    {pkg.category === 'membership'
                      ? `储值会员 ${TIER_ORDER.length} 级通用`
                      : '会员价开单'}
                  </span>
                </div>

                <div className="pkg-card__foot">
                  <div className="pkg-card__foot-actions">
                    <button
                      type="button"
                      className={`btn ${isFeatured ? 'btn--volt' : 'btn--primary'} btn--sm`}
                      onClick={() => setSellPackageId(pkg.id)}
                      disabled={!pkg.active}
                      aria-label={pkg.active ? `售卡开单 ${pkg.name}` : `已下架 ${pkg.name}`}
                    >
                      {pkg.active ? '售卡 / 开单' : '已下架'}
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--ghost icon-btn--sm"
                      onClick={() => setPackageForm({ open: true, mode: 'edit', packageId: pkg.id })}
                      aria-label={`编辑套餐 ${pkg.name}`}
                    >
                      <Edit3 size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="pkg-card__toggle">
                    <span>{pkg.active ? '上架中' : '已下架'}</span>
                    <Switch
                      checked={pkg.active}
                      onChange={(next) => handleToggle(pkg, next)}
                      label={`上架状态 ${pkg.name}`}
                    />
                  </div>
                </div>

                {isFeatured ? (
                  <div className="pkg-card__flagship-note">
                    <span className="live-dot" aria-hidden="true" />
                    王牌年卡 · 适用于特斯拉 Model 3 / Y / S / X
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <div className="packages-footnote">
        <span>
          <ArrowUpRight size={14} aria-hidden="true" /> 价格与内容调整仅影响新开单，历史工单保留成交时快照。
        </span>
        <span>共 {formatNumber(totalSold)} 单累计售出</span>
      </div>

      <CreateOrderSheet
        open={sellPackageId !== null}
        onClose={() => setSellPackageId(null)}
        prefill={sellPackageId ? { packageId: sellPackageId } : undefined}
      />
      <PackageFormSheet
        open={packageForm.open}
        onClose={() => setPackageForm((current) => ({ ...current, open: false }))}
        mode={packageForm.mode}
        packageId={packageForm.packageId}
        onCreated={(_id, category: PackageCategory) => {
          setFilter(
            category === 'tesla_care' || category === 'tesla_health'
              ? 'tesla'
              : category === 'maintenance'
                ? 'maintenance'
                : category === 'detailing'
                  ? 'detailing'
                  : 'membership',
          );
          setQuery('');
        }}
      />
    </div>
  );
}
