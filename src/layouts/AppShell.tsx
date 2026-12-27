import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Moon,
  PackageOpen,
  Search,
  Sun,
  TriangleAlert,
  UserRound,
  Users,
  Zap,
} from 'lucide-react';
import { ADMIN_NAME, ADMIN_ROLE, STORE_BRANCH } from '../config/app';
import { useAdmin } from '../store/AdminStore';
import { getNotifications, type AdminNotification } from '../store/selectors';
import { greetingForHour, weekdayCN } from '../utils/date';
import { monogram } from '../utils/format';
import { GlobalSearchSheet } from '../components/sheets/GlobalSearchSheet';
import { BrandLockup } from '../components/ui/BrandMark';

interface NavItem {
  to: string;
  label: string;
  en: string;
  icon: typeof LayoutDashboard;
}

const SIDEBAR_NAV: NavItem[] = [
  { to: '/', label: '工作台', en: 'COMMAND', icon: LayoutDashboard },
  { to: '/tesla', label: '特斯拉专修', en: 'TESLA', icon: Zap },
  { to: '/members', label: '会员档案', en: 'MEMBERS', icon: Users },
  { to: '/orders', label: '服务工单', en: 'ORDERS', icon: ClipboardList },
  { to: '/packages', label: '套餐中心', en: 'PACKAGES', icon: PackageOpen },
  { to: '/me', label: '我的', en: 'SETTINGS', icon: UserRound },
];

const BOTTOM_NAV: NavItem[] = [
  { to: '/', label: '工作台', en: 'COMMAND', icon: LayoutDashboard },
  { to: '/members', label: '会员', en: 'MEMBERS', icon: Users },
  { to: '/orders', label: '工单', en: 'ORDERS', icon: ClipboardList },
  { to: '/packages', label: '套餐', en: 'PACKAGES', icon: PackageOpen },
  { to: '/me', label: '我的', en: 'SETTINGS', icon: UserRound },
];

function pageMeta(pathname: string): { title: string; en: string } {
  if (pathname === '/') return { title: '工作台', en: 'COMMAND CENTER' };
  if (pathname.startsWith('/tesla')) return { title: '特斯拉专修', en: 'TESLA SPECIALIST' };
  if (pathname === '/members') return { title: '会员档案', en: 'MEMBERS' };
  if (pathname.startsWith('/members/')) return { title: '会员详情', en: 'MEMBER FILE' };
  if (pathname === '/orders') return { title: '服务工单', en: 'SERVICE BOARD' };
  if (pathname.startsWith('/orders/')) return { title: '工单详情', en: 'WORK ORDER' };
  if (pathname.startsWith('/appointments')) return { title: '预约日程', en: 'APPOINTMENTS' };
  if (pathname.startsWith('/packages')) return { title: '套餐中心', en: 'PACKAGES' };
  if (pathname.startsWith('/me')) return { title: '我的', en: 'SETTINGS' };
  return { title: '页面', en: 'NOT FOUND' };
}

function isActiveRoute(to: string, pathname: string): boolean {
  if (to === '/') return pathname === '/';
  if (to === '/orders') return pathname.startsWith('/orders') || pathname.startsWith('/appointments');
  return pathname === to || pathname.startsWith(`${to}/`);
}

function notificationIcon(item: AdminNotification) {
  if (item.kind === 'order') return <CheckCircle2 size={17} strokeWidth={2} aria-hidden="true" />;
  if (item.kind === 'appointment') return <CalendarDays size={17} strokeWidth={2} aria-hidden="true" />;
  return <TriangleAlert size={17} strokeWidth={2} aria-hidden="true" />;
}

export function AppShell() {
  const { state, setTheme } = useAdmin();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const now = new Date();
  const meta = pageMeta(location.pathname);
  const notifications = useMemo(() => getNotifications(state, now), [state, now]);
  const activeOrders = state.orders.filter((order) =>
    ['pending', 'in_progress', 'ready'].includes(order.status),
  ).length;
  const theme = state.settings.theme;

  useEffect(() => {
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === '/' && !isTyping && !searchOpen) {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === 'Escape' && notifOpen) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [notifOpen, searchOpen]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        跳到主要内容
      </a>

      <aside className="sidebar" aria-label="主导航">
        <div className="sidebar__brand">
          <BrandLockup />
        </div>

        <div className="sidebar__store">
          <span className="eyebrow mono">STORE · 西北旺</span>
          <strong>{STORE_BRANCH}</strong>
          <span className="sidebar__hours">
            <span className="live-dot" aria-hidden="true" /> 营业中 · 08:30 – 19:00
          </span>
        </div>

        <nav className="side-nav" aria-label="侧边导航">
          {SIDEBAR_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(item.to, location.pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`side-link ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={19} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                <span className="side-link__label">{item.label}</span>
                {item.to === '/orders' && activeOrders > 0 ? (
                  <span className="side-link__badge num">{activeOrders}</span>
                ) : (
                  <span className="side-link__en mono">{item.en}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar__foot">
          <Link to="/me" className="side-profile" aria-label="查看何金良的个人设置">
            <span className="avatar avatar--md avatar--ink">{monogram(ADMIN_NAME)}</span>
            <span className="side-profile__text">
              <strong>{ADMIN_NAME}</strong>
              <span>{ADMIN_ROLE}</span>
            </span>
            <span className="side-profile__status" aria-label="在线" />
          </Link>
          <p className="sidebar__tagline">纯前端演示 · 数据保存于本机浏览器</p>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar__left">
            <div className="mobile-brand">
              <BrandLockup compact />
            </div>
            <div className="topbar__context">
              <span className="topbar__en mono">{meta.en}</span>
              <span className="topbar__title">{meta.title}</span>
              <span className="topbar__divider" aria-hidden="true" />
              <span className="topbar__store">{STORE_BRANCH} · {weekdayCN(now)} {greetingForHour(now.getHours())}</span>
            </div>
          </div>

          <div className="topbar__actions">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="搜索会员、车牌、工单"
            >
              <Search size={17} strokeWidth={2} aria-hidden="true" />
              <span className="search-trigger__text">搜索会员、车牌、工单…</span>
              <kbd className="search-trigger__kbd mono">⌘K</kbd>
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--topbar topbar__search-mobile"
              onClick={() => setSearchOpen(true)}
              aria-label="搜索会员、车牌、工单"
            >
              <Search size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--topbar"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
              title={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
            >
              {theme === 'dark' ? (
                <Sun size={19} strokeWidth={1.9} aria-hidden="true" />
              ) : (
                <Moon size={19} strokeWidth={1.9} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--topbar notif-trigger"
              onClick={() => setNotifOpen((open) => !open)}
              aria-label={`消息提醒，${notifications.length} 条`}
              aria-expanded={notifOpen}
            >
              <Bell size={19} strokeWidth={1.9} aria-hidden="true" />
              {notifications.length > 0 ? (
                <span className="notif-badge num" aria-hidden="true">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              ) : null}
            </button>
            <Link to="/me" className="topbar-avatar" aria-label={`${ADMIN_NAME} · ${ADMIN_ROLE}`}>
              <span className="avatar avatar--sm avatar--ink">{monogram(ADMIN_NAME)}</span>
            </Link>
          </div>
        </header>

        <main id="main-content" className="page-container" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="底部导航">
        {BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActiveRoute(item.to, location.pathname);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`bottom-link ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <span className="bottom-link__icon">
                <Icon size={21} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
                {item.to === '/orders' && activeOrders > 0 ? (
                  <span className="bottom-link__badge num" aria-hidden="true">
                    {activeOrders}
                  </span>
                ) : null}
              </span>
              <span className="bottom-link__label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {notifOpen
        ? createPortal(
            <>
              <div
                className="notif-scrim"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
              <section className="notif-panel" role="dialog" aria-label="消息提醒" aria-modal="false">
                <header className="notif-panel__head">
                  <div>
                    <span className="eyebrow mono">NOTIFICATIONS</span>
                    <h2>消息提醒</h2>
                  </div>
                  <span className="notif-panel__count">
                    {notifications.length} 条待关注
                  </span>
                </header>
                {notifications.length === 0 ? (
                  <div className="notif-panel__empty">
                    <CheckCircle2 size={22} strokeWidth={1.8} aria-hidden="true" />
                    <strong>当前没有待处理提醒</strong>
                    <p>待交付工单、今日预约与特斯拉健康预警会出现在这里。</p>
                  </div>
                ) : (
                  <div className="notif-list">
                    {notifications.map((item) => (
                      <Link
                        key={item.id}
                        to={item.to}
                        className="notif-item"
                        onClick={() => setNotifOpen(false)}
                      >
                        <span className={`notif-item__icon tone--${item.tone}`}>
                          {notificationIcon(item)}
                        </span>
                        <span className="notif-item__body">
                          <strong>{item.title}</strong>
                          <span>{item.detail}</span>
                        </span>
                        <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" className="notif-item__arrow" />
                      </Link>
                    ))}
                  </div>
                )}
                <footer className="notif-panel__foot">
                  <Link to="/appointments" onClick={() => setNotifOpen(false)} className="text-link">
                    查看预约日程 <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/tesla" onClick={() => setNotifOpen(false)} className="text-link">
                    特斯拉专修中心 <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </footer>
              </section>
            </>,
            document.body,
          )
        : null}

      <GlobalSearchSheet open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
