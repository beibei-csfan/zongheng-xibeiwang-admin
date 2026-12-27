import { useEffect, useState, type FormEvent } from 'react';
import { App } from 'antd';
import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Edit3,
  Gift,
  HardDrive,
  Info,
  MapPin,
  Moon,
  Phone,
  RotateCcw,
  ShieldCheck,
  Store,
  Sun,
  UserRound,
  Users,
  Wrench,
} from 'lucide-react';
import { ADMIN_NAME, ADMIN_ROLE, APP_VERSION, STORE_BRANCH } from '../config/app';
import { STAFF_ROLE_META } from '../config/domainMeta';
import { FormField, Switch } from '../components/ui/FormField';
import { SectionHead } from '../components/ui/SectionHead';
import { Sheet } from '../components/ui/Sheet';
import { useAdmin } from '../store/AdminStore';
import type { NotificationPrefs, StoreProfile } from '../types/domain';
import { dayKey } from '../utils/date';
import { formatMoney, formatNumber, monogram } from '../utils/format';

const NOTIFICATION_ROWS: Array<{
  key: keyof NotificationPrefs;
  title: string;
  description: string;
  icon: typeof Bell;
}> = [
  {
    key: 'readyOrder',
    title: '待交付提醒',
    description: '工单转为待交付时，在消息中心提示通知车主提车。',
    icon: CheckCircle2,
  },
  {
    key: 'appointment',
    title: '预约到店提醒',
    description: '每日汇总待到店预约，并在消息中心提示下一位车主。',
    icon: Bell,
  },
  {
    key: 'maintenance',
    title: '保养到期提醒',
    description: '特斯拉健康预警与车辆下次养护日期临近时提醒跟进。',
    icon: Wrench,
  },
  {
    key: 'birthday',
    title: '会员生日提醒',
    description: '会员生日月提示赠送座舱养护礼遇（演示偏好开关）。',
    icon: Gift,
  },
];

export function SettingsPage() {
  const { state, setTheme, setNotification, updateStore, resetData } = useAdmin();
  const { message, modal } = App.useApp();
  const [storeOpen, setStoreOpen] = useState(false);

  const theme = state.settings.theme;
  const store = state.settings.store;

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'zongheng-xibeiwang-admin',
      version: APP_VERSION,
      store: store.branch,
      data: state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `zongheng-xibeiwang-admin-${dayKey(new Date())}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    message.success('数据已导出为 JSON 文件');
  };

  const handleReset = () => {
    modal.confirm({
      title: '重置为演示数据？',
      content:
        '将清空当前浏览器内的会员、车辆、工单、套餐、预约与设置，恢复为初始演示状态（浅色模式、11 位会员、11 个套餐）。此操作不可撤销，建议先导出备份。',
      okText: '确认重置',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => {
        resetData();
        setStoreOpen(false);
        message.success('已恢复初始演示数据，主题已回到浅色模式');
      },
    });
  };

  return (
    <div className="page page--settings">
      <header className="page-head">
        <div className="page-head__main">
          <span className="eyebrow mono">SETTINGS · 门店与账号</span>
          <h1 className="page-title">我的</h1>
          <p className="page-sub">超管店长工作台 · 账号权限、门店资料、通知偏好与本地数据管理。</p>
        </div>
      </header>

      <section className="profile-card" aria-labelledby="profile-name">
        <div className="profile-card__grid" aria-hidden="true" />
        <div className="profile-card__identity">
          <span className="avatar avatar--xl avatar--volt">{monogram(ADMIN_NAME)}</span>
          <div>
            <span className="live-pill live-pill--dark">
              <span className="live-dot" aria-hidden="true" /> ONLINE · 当前登录
            </span>
            <h2 id="profile-name">
              {ADMIN_NAME}
              <span className="title-role title-role--dark">{ADMIN_ROLE}</span>
            </h2>
            <p>
              {store.name} · {store.branch} · 工号 ZC-XBW-001
            </p>
            <div className="profile-card__permissions">
              {['全部模块', '财务可见', '套餐定价', '会员数据', '工单流转', '门店设置'].map((item) => (
                <span key={item} className="profile-perm">
                  <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" /> {item}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="profile-card__stats">
          <div>
            <span>在管会员</span>
            <strong className="num">{state.members.length}</strong>
          </div>
          <div>
            <span>今日工单</span>
            <strong className="num">
              {state.orders.filter((order) => dayKey(new Date(order.createdAt)) === dayKey(new Date()) && order.status !== 'cancelled').length}
            </strong>
          </div>
          <div>
            <span>在管车辆</span>
            <strong className="num">{state.vehicles.length}</strong>
          </div>
          <div>
            <span>团队成员</span>
            <strong className="num">{state.staff.length}</strong>
          </div>
        </div>
      </section>

      <div className="settings-grid">
        <div className="settings-col settings-col--main">
          <section className="card card--pad settings-card" aria-labelledby="settings-theme-title">
            <SectionHead
              kicker="APPEARANCE · 外观"
              title="主题模式"
              subtitle="默认浅色模式；切换后立即生效并保存到当前浏览器。"
            />
            <div className="theme-options" role="radiogroup" aria-labelledby="settings-theme-title">
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                className={`theme-option theme-option--light ${theme === 'light' ? 'is-selected' : ''}`}
                onClick={() => {
                  setTheme('light');
                  message.success('已切换为浅色模式');
                }}
                data-testid="theme-light"
              >
                <span className="theme-option__preview" aria-hidden="true">
                  <span className="theme-option__bar" />
                  <span className="theme-option__block theme-option__block--a" />
                  <span className="theme-option__block theme-option__block--b" />
                  <span className="theme-option__block theme-option__block--c" />
                </span>
                <span className="theme-option__body">
                  <span className="theme-option__title">
                    <Sun size={17} strokeWidth={2} aria-hidden="true" /> 浅色模式
                    {theme === 'light' ? <span className="theme-option__current">默认</span> : null}
                  </span>
                  <span className="theme-option__desc">暖白纸感画布 · 石墨文字 · 精密仪表风格</span>
                </span>
                {theme === 'light' ? (
                  <span className="theme-option__check" aria-hidden="true">
                    <CheckCircle2 size={18} strokeWidth={2.2} />
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                className={`theme-option theme-option--dark ${theme === 'dark' ? 'is-selected' : ''}`}
                onClick={() => {
                  setTheme('dark');
                  message.success('已切换为深色模式');
                }}
                data-testid="theme-dark"
              >
                <span className="theme-option__preview" aria-hidden="true">
                  <span className="theme-option__bar" />
                  <span className="theme-option__block theme-option__block--a" />
                  <span className="theme-option__block theme-option__block--b" />
                  <span className="theme-option__block theme-option__block--c" />
                </span>
                <span className="theme-option__body">
                  <span className="theme-option__title">
                    <Moon size={17} strokeWidth={2} aria-hidden="true" /> 深色模式
                    {theme === 'dark' ? <span className="theme-option__current">当前</span> : null}
                  </span>
                  <span className="theme-option__desc">石墨深夜画布 · 荧光绿强调 · 夜间值守更护眼</span>
                </span>
                {theme === 'dark' ? (
                  <span className="theme-option__check" aria-hidden="true">
                    <CheckCircle2 size={18} strokeWidth={2.2} />
                  </span>
                ) : null}
              </button>
            </div>
          </section>

          <section className="card card--pad settings-card" aria-labelledby="settings-notif-title">
            <SectionHead
              kicker="NOTIFICATIONS · 通知偏好"
              title="消息提醒"
              subtitle="开关即时保存；消息中心会根据待交付、今日预约与特斯拉健康数据生成提醒。"
              action={<span className="autosave-note">已自动保存</span>}
            />
            <div className="pref-list">
              {NOTIFICATION_ROWS.map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.key} className="pref-row">
                    <span className="pref-row__icon">
                      <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <div className="pref-row__text">
                      <strong>{row.title}</strong>
                      <span>{row.description}</span>
                    </div>
                    <Switch
                      checked={state.settings.notifications[row.key]}
                      onChange={(next) => {
                        setNotification(row.key, next);
                        message.success(`${row.title}已${next ? '开启' : '关闭'}`);
                      }}
                      label={row.title}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card card--pad settings-card" aria-labelledby="settings-data-title">
            <SectionHead
              kicker="DATA · 本地数据"
              title="数据管理"
              subtitle="本应用为纯前端演示，所有数据仅保存在当前浏览器的 localStorage，不会上传服务器。"
            />
            <div className="data-stats">
              <div>
                <span>会员</span>
                <strong className="num">{state.members.length}</strong>
              </div>
              <div>
                <span>车辆</span>
                <strong className="num">{state.vehicles.length}</strong>
              </div>
              <div>
                <span>工单</span>
                <strong className="num">{state.orders.length}</strong>
              </div>
              <div>
                <span>套餐</span>
                <strong className="num">{state.packages.length}</strong>
              </div>
              <div>
                <span>预约</span>
                <strong className="num">{state.appointments.length}</strong>
              </div>
              <div>
                <span>累计售出</span>
                <strong className="num">{formatNumber(state.orders.filter((order) => order.status !== 'cancelled').length)}</strong>
              </div>
            </div>
            <div className="data-actions">
              <button type="button" className="btn btn--ghost" onClick={handleExport}>
                <Download size={16} strokeWidth={2.1} aria-hidden="true" /> 导出 JSON 数据
              </button>
              <button type="button" className="btn btn--danger" onClick={handleReset}>
                <RotateCcw size={16} strokeWidth={2.1} aria-hidden="true" /> 重置演示数据
              </button>
            </div>
            <div className="data-note">
              <HardDrive size={15} strokeWidth={2} aria-hidden="true" />
              <span>
                存储键：<code className="mono">zhzc-xibei-admin-v1</code> · 当前主题：{theme === 'light' ? '浅色' : '深色'} · 数据版本 v{state.version}
              </span>
            </div>
          </section>

          <section className="card card--pad settings-card settings-about" aria-labelledby="settings-about-title">
            <SectionHead kicker="ABOUT · 关于" title="应用信息" />
            <div className="about-rows">
              <div>
                <span>应用名称</span>
                <strong>纵横驰骋 · 西北旺会员后台</strong>
              </div>
              <div>
                <span>版本</span>
                <strong className="mono">v{APP_VERSION} · PURE FRONTEND</strong>
              </div>
              <div>
                <span>技术栈</span>
                <strong>React 18 · Ant Design 5 · Vite 6 · TypeScript · Bun</strong>
              </div>
              <div>
                <span>服务门店</span>
                <strong>{store.name} · {STORE_BRANCH}</strong>
              </div>
              <div>
                <span>身份说明</span>
                <strong>当前工作台固定为超管店长 {ADMIN_NAME}，无后端登录。</strong>
              </div>
            </div>
            <p className="about-footnote">
              <Info size={14} strokeWidth={2} aria-hidden="true" />
              特斯拉养护建议参考纵横六维检测标准，具体施工以车辆提示与到店实测数据为准。
            </p>
          </section>
        </div>

        <div className="settings-col settings-col--side">
          <section className="card card--pad settings-card" aria-labelledby="settings-store-title">
            <SectionHead
              kicker="STORE · 门店资料"
              title="门店信息"
              subtitle="用于工作台展示、开单抬头与导出数据。"
              action={
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStoreOpen(true)}>
                  <Edit3 size={15} strokeWidth={2.1} aria-hidden="true" /> 编辑
                </button>
              }
            />
            <div className="store-card">
              <div className="store-card__logo" aria-hidden="true">
                <Store size={22} strokeWidth={1.9} />
              </div>
              <div className="store-card__main">
                <strong>{store.branch}</strong>
                <span>{store.name}</span>
                <span className="store-card__status">
                  <span className="live-dot" aria-hidden="true" /> 营业中 · {store.hours}
                </span>
              </div>
            </div>
            <ul className="store-facts">
              <li>
                <MapPin size={15} strokeWidth={2} aria-hidden="true" />
                <span>{store.address}</span>
              </li>
              <li>
                <Phone size={15} strokeWidth={2} aria-hidden="true" />
                <span>{store.phone}</span>
              </li>
              <li>
                <Clock size={15} strokeWidth={2} aria-hidden="true" />
                <span>{store.hours} · 全年无休（演示）</span>
              </li>
              <li>
                <Wrench size={15} strokeWidth={2} aria-hidden="true" />
                <span>{store.bays} 个标准工位 · 月营收目标 {formatMoney(store.monthlyTarget)}</span>
              </li>
            </ul>
          </section>

          <section className="card card--pad settings-card" aria-labelledby="settings-team-title">
            <SectionHead
              kicker="TEAM · 门店团队"
              title={`团队成员（${state.staff.length}）`}
              subtitle="技师与顾问在开单、预约时可直接指派。"
            />
            <div className="team-list">
              {state.staff.map((member) => {
                const roleMeta = STAFF_ROLE_META[member.role];
                const isCurrent = member.role === 'manager';
                return (
                  <div key={member.id} className={`team-row ${isCurrent ? 'is-current' : ''}`}>
                    <span className={`avatar avatar--md ${isCurrent ? 'avatar--volt' : 'avatar--soft'}`}>
                      {monogram(member.name)}
                    </span>
                    <div className="team-row__main">
                      <div className="team-row__name">
                        <strong>{member.name}</strong>
                        {isCurrent ? (
                          <span className="mini-tag mini-tag--accent">
                            <BadgeCheck size={12} strokeWidth={2.2} aria-hidden="true" /> 当前登录
                          </span>
                        ) : null}
                      </div>
                      <span className="team-row__role">
                        {member.title} · <span className="mono">{roleMeta.en}</span>
                      </span>
                      <div className="team-row__tags">
                        {member.specialty.map((tag) => (
                          <span key={tag} className="mini-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="team-row__phone">{member.phone}</span>
                  </div>
                );
              })}
            </div>
            <div className="team-footnote">
              <Users size={14} strokeWidth={2} aria-hidden="true" />
              <span>当前演示固定超管店长身份；团队资料为只读展示，可在重置后恢复默认。</span>
            </div>
          </section>

          <section className="card card--pad settings-card settings-quick-card" aria-label="快捷说明">
            <div className="settings-quick">
              <span className="settings-quick__icon">
                <UserRound size={19} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <strong>超管店长权限</strong>
                <span>可查看全部会员、财务、套餐定价与工单流转；数据保存在本机浏览器，不上传服务器。</span>
              </div>
            </div>
            <div className="settings-quick">
              <span className="settings-quick__icon">
                <Database size={19} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <strong>演示数据可随时重置</strong>
                <span>若需重新演示完整流程，可导出备份后在数据管理重置为初始状态。</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      <StoreFormSheet open={storeOpen} onClose={() => setStoreOpen(false)} onSave={updateStore} />
    </div>
  );
}

function StoreFormSheet({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (changes: Partial<StoreProfile>) => { ok: boolean; error?: string };
}) {
  const { state } = useAdmin();
  const { message } = App.useApp();
  const store = state.settings.store;
  const [name, setName] = useState(store.name);
  const [branch, setBranch] = useState(store.branch);
  const [address, setAddress] = useState(store.address);
  const [phone, setPhone] = useState(store.phone);
  const [hours, setHours] = useState(store.hours);
  const [bays, setBays] = useState(String(store.bays));
  const [monthlyTarget, setMonthlyTarget] = useState(String(store.monthlyTarget));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    if (!open) return;
    setName(store.name);
    setBranch(store.branch);
    setAddress(store.address);
    setPhone(store.phone);
    setHours(store.hours);
    setBays(String(store.bays));
    setMonthlyTarget(String(store.monthlyTarget));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string | undefined> = {};
    if (!name.trim()) nextErrors.name = '请输入公司名称';
    if (!branch.trim()) nextErrors.branch = '请输入分店名称';
    if (!address.trim()) nextErrors.address = '请输入门店地址';
    if (!phone.trim()) nextErrors.phone = '请输入联系电话';
    if (!hours.trim()) nextErrors.hours = '请输入营业时间';
    if (!Number.isFinite(Number(bays)) || Number(bays) < 1 || Number(bays) > 50) {
      nextErrors.bays = '工位数量需在 1 – 50 之间';
    }
    if (!Number.isFinite(Number(monthlyTarget)) || Number(monthlyTarget) < 1000) {
      nextErrors.monthlyTarget = '月营收目标需不低于 1,000 元';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    const result = onSave({
      name,
      branch,
      address,
      phone,
      hours,
      bays: Number(bays),
      monthlyTarget: Number(monthlyTarget),
    });
    if (!result.ok) {
      message.error(result.error ?? '保存失败');
      return;
    }
    message.success('门店资料已更新');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="编辑门店资料"
      kicker="STORE PROFILE · 门店信息"
      subtitle="修改后立即同步工作台、工单抬头与导出数据。"
      size="md"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="store-form" className="btn btn--primary">
            保存门店资料
          </button>
        </>
      }
    >
      <form id="store-form" className="sheet-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid form-grid--2">
          <FormField label="公司名称" htmlFor="store-name" required error={errors.name} full>
            <input id="store-name" className="input" value={name} onChange={(event) => { setName(event.target.value); setErrors((c) => ({ ...c, name: undefined })); }} />
          </FormField>
          <FormField label="分店名称" htmlFor="store-branch" required error={errors.branch}>
            <input id="store-branch" className="input" value={branch} onChange={(event) => { setBranch(event.target.value); setErrors((c) => ({ ...c, branch: undefined })); }} />
          </FormField>
          <FormField label="联系电话" htmlFor="store-phone" required error={errors.phone}>
            <input id="store-phone" className="input" value={phone} onChange={(event) => { setPhone(event.target.value); setErrors((c) => ({ ...c, phone: undefined })); }} />
          </FormField>
          <FormField label="门店地址" htmlFor="store-address" required error={errors.address} full>
            <input id="store-address" className="input" value={address} onChange={(event) => { setAddress(event.target.value); setErrors((c) => ({ ...c, address: undefined })); }} />
          </FormField>
          <FormField label="营业时间" htmlFor="store-hours" required error={errors.hours}>
            <input id="store-hours" className="input" value={hours} onChange={(event) => { setHours(event.target.value); setErrors((c) => ({ ...c, hours: undefined })); }} placeholder="08:30 – 19:00" />
          </FormField>
          <FormField label="工位数量" htmlFor="store-bays" required error={errors.bays}>
            <input id="store-bays" className="input" type="number" min={1} max={50} value={bays} onChange={(event) => { setBays(event.target.value); setErrors((c) => ({ ...c, bays: undefined })); }} />
          </FormField>
          <FormField label="月营收目标（元）" htmlFor="store-target" required error={errors.monthlyTarget} hint="用于工作台本月目标进度条">
            <div className="input-affix">
              <span className="input-affix__prefix">¥</span>
              <input id="store-target" className="input input--affix" type="number" min={1000} step={1000} value={monthlyTarget} onChange={(event) => { setMonthlyTarget(event.target.value); setErrors((c) => ({ ...c, monthlyTarget: undefined })); }} />
            </div>
          </FormField>
        </div>
      </form>
    </Sheet>
  );
}
