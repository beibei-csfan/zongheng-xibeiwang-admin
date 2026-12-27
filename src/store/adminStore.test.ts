import { describe, expect, test } from 'bun:test';
import { createSeedState } from '../data/seed';
import type {
  AddMemberInput,
  AdminState,
  AppointmentInput,
  PackageInput,
} from '../types/domain';
import { formatPercent, formatMoney, monogram } from '../utils/format';
import { getTeslaAlerts, getTeslaFleetStats, getTeslaStatus } from '../utils/tesla';
import { isPhone, normalizePlate, parseTags, validatePlate, validateVin } from '../utils/validation';
import { applyAction } from './reducer';
import {
  getDashboardMetrics,
  getNotifications,
  getOrderProgress,
  getPackageSalesFor,
  getTeslaFleet,
  searchGlobal,
} from './selectors';

const NOW = new Date(2026, 11, 27, 10, 30, 0);

function seed(): AdminState {
  return createSeedState(NOW);
}

const sampleMemberInput: AddMemberInput = {
  name: '测试车主',
  phone: '13800138099',
  tier: 'gold',
  tags: ['测试', '特斯拉'],
  notes: '自动化测试建档',
  vehicle: {
    brand: 'tesla',
    model: 'Model Y 长续航全轮驱动版',
    year: 2025,
    plate: '京ADT8899',
    vin: 'LRWYHCFS8SC123456',
    color: '珍珠白',
    mileage: 1200,
    nextServiceDate: '2027-01-26',
    nextServiceNote: '首年体检',
    tesla: {
      batterySoh: 99.2,
      rangeKm: 520,
      softwareVersion: '2026.44.25',
    },
  },
};

describe('seed state', () => {
  test('contains realistic members, vehicles, packages and orders', () => {
    const state = seed();
    expect(state.version).toBe(1);
    expect(state.members).toHaveLength(11);
    expect(state.vehicles).toHaveLength(11);
    expect(state.vehicles.filter((v) => v.brand === 'tesla')).toHaveLength(5);
    expect(state.packages).toHaveLength(11);
    expect(state.orders).toHaveLength(49);
    expect(state.appointments).toHaveLength(9);
    expect(state.staff).toHaveLength(5);
    expect(state.settings.theme).toBe('light');
    expect(state.settings.store.branch).toBe('西北旺分店');
    expect(state.staff[0]?.name).toBe('何金良');
    expect(state.staff[0]?.title).toBe('超管 · 店长');
  });

  test('dashboard metrics derive today revenue and Tesla fleet from data', () => {
    const state = seed();
    const metrics = getDashboardMetrics(state, NOW);
    expect(metrics.todayRevenue).toBe(14528);
    expect(metrics.todayOrders).toBe(8);
    expect(metrics.todayNewMembers).toBe(1);
    expect(metrics.totalMembers).toBe(11);
    expect(metrics.teslaMembers).toBe(5);
    expect(metrics.activeOrders).toBe(6);
    expect(metrics.pendingOrders).toBe(2);
    expect(metrics.inProgressOrders).toBe(2);
    expect(metrics.readyOrders).toBe(2);
    expect(metrics.todayAppointments).toBe(6);
    expect(metrics.pendingAppointments).toBe(4);
    expect(metrics.weeklySeries).toHaveLength(7);
    expect(metrics.weeklySeries[6]?.isToday).toBe(true);
    expect(metrics.weeklySeries[6]?.value).toBe(14528);
    expect(metrics.brandMix[0]?.brand).toBe('tesla');
    expect(metrics.brandMix[0]?.count).toBe(5);
    expect(metrics.monthRevenue).toBeGreaterThan(metrics.todayRevenue);
    expect(metrics.targetProgress).toBeGreaterThan(0);
    expect(metrics.hotPackages[0]?.sold).toBeGreaterThan(0);
    expect(metrics.averageOrderValue).toBe(1816);
  });

  test('Tesla health data produces graded alerts, including critical 江砚 case', () => {
    const state = seed();
    const jiang = state.vehicles.find((v) => v.id === 'v-005');
    const shen = state.vehicles.find((v) => v.id === 'v-004');
    const chen = state.vehicles.find((v) => v.id === 'v-001');
    expect(jiang).toBeDefined();
    expect(shen).toBeDefined();
    expect(chen).toBeDefined();
    if (!jiang || !shen || !chen) return;
    const jiangAlerts = getTeslaAlerts(jiang);
    expect(jiangAlerts.some((a) => a.id === 'cell-delta-high' && a.level === 'danger')).toBe(true);
    expect(jiangAlerts.some((a) => a.id === 'tire-low' && a.level === 'danger')).toBe(true);
    expect(getTeslaStatus(jiang).level).toBe('critical');
    expect(getTeslaAlerts(shen)).toHaveLength(0);
    expect(getTeslaStatus(shen).level).toBe('healthy');
    expect(getTeslaAlerts(chen).some((a) => a.id === 'cabin-filter-soon')).toBe(true);
    expect(getTeslaStatus(chen).level).toBe('attention');
    const fleet = getTeslaFleetStats(state.vehicles);
    expect(fleet.total).toBe(5);
    expect(fleet.criticalCount).toBe(2);
    expect(fleet.attentionCount).toBe(4);
    expect(fleet.averageSoh).toBeGreaterThan(90);
    const rows = getTeslaFleet(state);
    expect(rows[0]?.status.level).toBe('critical');
  });

  test('package sales are derived from non-cancelled orders', () => {
    const state = seed();
    const sales = getPackageSalesFor(state, 'pkg-tsl-care');
    expect(sales.sold).toBeGreaterThan(0);
    expect(sales.revenue).toBe(sales.sold * 3680);
    for (const pkg of state.packages) {
      expect(getPackageSalesFor(state, pkg.id).sold).toBeGreaterThan(0);
    }
  });

  test('notifications include ready orders, appointments and Tesla alerts', () => {
    const state = seed();
    const notifications = getNotifications(state, NOW);
    expect(notifications.length).toBeGreaterThan(2);
    expect(notifications.some((n) => n.kind === 'order')).toBe(true);
    expect(notifications.some((n) => n.kind === 'appointment')).toBe(true);
    expect(notifications.some((n) => n.kind === 'tesla' && n.tone === 'red')).toBe(true);
  });
});

describe('member & vehicle actions', () => {
  test('addMember creates member + Tesla vehicle with defaults and bumps sequence', () => {
    const state = seed();
    const { state: next, result } = applyAction(state, { type: 'ADD_MEMBER', payload: sampleMemberInput });
    expect(result.ok).toBe(true);
    expect(result.id).toBe('m-012');
    expect(next.members).toHaveLength(12);
    expect(next.vehicles).toHaveLength(12);
    expect(next.nextSeq.member).toBe(13);
    expect(next.nextSeq.vehicle).toBe(13);
    const created = next.vehicles.find((v) => v.id === 'v-012');
    expect(created?.plate).toBe('京AD·T8899');
    expect(created?.tesla?.batterySoh).toBe(99.2);
    expect(created?.tesla?.tirePressure).toEqual([2.9, 2.9, 2.9, 2.9]);
    expect(created?.tesla?.heatPump).toBe(true);
  });

  test('addMember rejects duplicate phone, duplicate plate and missing fields', () => {
    const state = seed();
    const dupPhone = applyAction(state, {
      type: 'ADD_MEMBER',
      payload: { ...sampleMemberInput, phone: '13811729046', vehicle: { ...sampleMemberInput.vehicle, plate: '京ADT9988' } },
    });
    expect(dupPhone.result.ok).toBe(false);
    expect(dupPhone.result.error).toContain('手机号已建档');
    const dupPlate = applyAction(state, {
      type: 'ADD_MEMBER',
      payload: { ...sampleMemberInput, vehicle: { ...sampleMemberInput.vehicle, plate: '京AD58217' } },
    });
    expect(dupPlate.result.ok).toBe(false);
    expect(dupPlate.result.error).toContain('车牌已存在');
    const missing = applyAction(state, {
      type: 'ADD_MEMBER',
      payload: { ...sampleMemberInput, name: '   ' },
    });
    expect(missing.result.ok).toBe(false);
    expect(state.members).toHaveLength(11);
  });

  test('updateMember validates duplicate phone and updates profile', () => {
    const state = seed();
    const dup = applyAction(state, {
      type: 'UPDATE_MEMBER',
      payload: { id: 'm-001', changes: { phone: '13910883261' } },
    });
    expect(dup.result.ok).toBe(false);
    const okResult = applyAction(state, {
      type: 'UPDATE_MEMBER',
      payload: { id: 'm-001', changes: { name: ' 陈屿 ', tier: 'gold', tags: ['技术型车主'], notes: '  新备注 ' } },
    });
    expect(okResult.result.ok).toBe(true);
    const updated = okResult.state.members.find((m) => m.id === 'm-001');
    expect(updated?.tier).toBe('gold');
    expect(updated?.name).toBe('陈屿');
    expect(updated?.notes).toBe('新备注');
  });

  test('topUp adds balance and points, rejects invalid amounts and balance method', () => {
    const state = seed();
    const { state: next, result } = applyAction(state, {
      type: 'TOP_UP',
      payload: { memberId: 'm-011', amount: 3000, paymentMethod: 'wechat' },
    });
    expect(result.ok).toBe(true);
    const member = next.members.find((m) => m.id === 'm-011');
    expect(member?.balance).toBe(3300);
    expect(member?.points).toBe(360);
    expect(
      applyAction(state, { type: 'TOP_UP', payload: { memberId: 'm-011', amount: 0, paymentMethod: 'wechat' } }).result.ok,
    ).toBe(false);
    expect(
      applyAction(state, { type: 'TOP_UP', payload: { memberId: 'm-011', amount: 100, paymentMethod: 'balance' } })
        .result.ok,
    ).toBe(false);
  });

  test('addVehicle appends a vehicle and blocks duplicate plates', () => {
    const state = seed();
    const payload = {
      memberId: 'm-011',
      vehicle: {
        brand: 'volkswagen' as const,
        model: '高尔夫 GTI',
        year: 2021,
        plate: '京A·9Z7X1',
        vin: 'LFV3A23G1M3012345',
        color: '白色',
        mileage: 32000,
        nextServiceDate: '2027-02-01',
        nextServiceNote: '机油机滤',
      },
    };
    const { state: next, result } = applyAction(state, { type: 'ADD_VEHICLE', payload });
    expect(result.ok).toBe(true);
    expect(next.vehicles.filter((v) => v.memberId === 'm-011')).toHaveLength(2);
    const dup = applyAction(next, { type: 'ADD_VEHICLE', payload });
    expect(dup.result.ok).toBe(false);
  });
});

describe('order lifecycle', () => {
  const createCabinOrder = (state: AdminState) =>
    applyAction(state, {
      type: 'CREATE_ORDER',
      payload: {
        memberId: 'm-001',
        vehicleId: 'v-001',
        packageId: 'pkg-tsl-cabin',
        technicianId: 's-002',
        paymentMethod: 'balance',
        discount: 0,
        notes: '',
        at: '2026-12-27T02:40:00.000Z',
      },
    });

  test('createOrder using balance deducts balance, awards points and snapshots package', () => {
    const state = seed();
    const { state: next, result } = createCabinOrder(state);
    expect(result.ok).toBe(true);
    expect(result.id).toBe('WO-0050');
    const member = next.members.find((m) => m.id === 'm-001');
    expect(member?.balance).toBe(6420 - 468);
    expect(member?.points).toBe(3280 + 46);
    const order = next.orders.find((o) => o.id === 'WO-0050');
    expect(order?.status).toBe('pending');
    expect(order?.amount).toBe(468);
    expect(order?.listAmount).toBe(468);
    expect(order?.checklist).toHaveLength(5);
    expect(order?.checklist.every((item) => !item.done)).toBe(true);
    expect(order?.events).toHaveLength(1);
    expect(next.nextSeq.order).toBe(51);
  });

  test('createOrder rejects insufficient balance, brand mismatch, inactive package and oversized discount', () => {
    const state = seed();
    const insufficient = applyAction(state, {
      type: 'CREATE_ORDER',
      payload: {
        memberId: 'm-011',
        vehicleId: 'v-011',
        packageId: 'pkg-de-care',
        technicianId: 's-003',
        paymentMethod: 'balance',
        discount: 0,
        notes: '',
        at: '2026-12-27T02:40:00.000Z',
      },
    });
    expect(insufficient.result.ok).toBe(false);
    expect(insufficient.result.error).toContain('余额不足');
    expect(insufficient.state.orders).toHaveLength(state.orders.length);

    const mismatch = applyAction(state, {
      type: 'CREATE_ORDER',
      payload: {
        memberId: 'm-011',
        vehicleId: 'v-011',
        packageId: 'pkg-tsl-cabin',
        technicianId: 's-002',
        paymentMethod: 'wechat',
        discount: 0,
        notes: '',
        at: '2026-12-27T02:40:00.000Z',
      },
    });
    expect(mismatch.result.ok).toBe(false);
    expect(mismatch.result.error).toContain('不适用');

    const disabledState: AdminState = {
      ...state,
      packages: state.packages.map((pkg) => (pkg.id === 'pkg-tsl-cabin' ? { ...pkg, active: false } : pkg)),
    };
    const disabled = createCabinOrder(disabledState);
    expect(disabled.result.ok).toBe(false);
    expect(disabled.result.error).toContain('已下架');

    const tooMuch = applyAction(state, {
      type: 'CREATE_ORDER',
      payload: {
        memberId: 'm-001',
        vehicleId: 'v-001',
        packageId: 'pkg-tsl-cabin',
        technicianId: 's-002',
        paymentMethod: 'wechat',
        discount: 9999,
        notes: '',
        at: '2026-12-27T02:40:00.000Z',
      },
    });
    expect(tooMuch.result.ok).toBe(false);
  });

  test('checklist toggles auto-advance pending -> in_progress -> ready, then delivery completes', () => {
    const state = seed();
    const created = createCabinOrder(state);
    const orderId = created.result.id ?? '';
    let current = created.state;
    let order = current.orders.find((o) => o.id === orderId);
    expect(order).toBeDefined();
    if (!order) return;
    const firstItem = order.checklist[0];
    expect(firstItem).toBeDefined();
    if (!firstItem) return;

    let result = applyAction(current, {
      type: 'TOGGLE_CHECKLIST',
      payload: { orderId, itemId: firstItem.id, at: '2026-12-27T02:45:00.000Z' },
    });
    expect(result.result.ok).toBe(true);
    expect(result.result.orderStatus).toBe('in_progress');
    current = result.state;
    order = current.orders.find((o) => o.id === orderId);
    expect(order?.status).toBe('in_progress');
    expect(getOrderProgress(order!).done).toBe(1);

    for (const item of order?.checklist.slice(1) ?? []) {
      result = applyAction(current, {
        type: 'TOGGLE_CHECKLIST',
        payload: { orderId, itemId: item.id, at: '2026-12-27T03:00:00.000Z' },
      });
      current = result.state;
    }
    order = current.orders.find((o) => o.id === orderId);
    expect(order?.status).toBe('ready');
    expect(getOrderProgress(order!).percent).toBe(100);

    const delivered = applyAction(current, {
      type: 'SET_ORDER_STATUS',
      payload: { orderId, status: 'completed', at: '2026-12-27T04:00:00.000Z' },
    });
    expect(delivered.result.ok).toBe(true);
    const completed = delivered.state.orders.find((o) => o.id === orderId);
    expect(completed?.status).toBe('completed');
    expect(completed?.completedAt).toBe('2026-12-27T04:00:00.000Z');
    expect(completed?.events[completed.events.length - 1]?.status).toBe('completed');

    const afterComplete = applyAction(delivered.state, {
      type: 'TOGGLE_CHECKLIST',
      payload: { orderId, itemId: firstItem.id, at: '2026-12-27T04:10:00.000Z' },
    });
    expect(afterComplete.result.ok).toBe(false);
  });

  test('unchecking a ready order checklist returns it to in_progress', () => {
    const state = seed();
    const readyOrder = state.orders.find((o) => o.id === 'WO-0049');
    const target = state.orders.find((o) => o.status === 'ready' && o.packageId === 'pkg-tsl-cabin');
    expect(target).toBeDefined();
    if (!target) return;
    const item = target.checklist[0];
    expect(item).toBeDefined();
    if (!item) return;
    const { state: next, result } = applyAction(state, {
      type: 'TOGGLE_CHECKLIST',
      payload: { orderId: target.id, itemId: item.id, at: '2026-12-27T05:00:00.000Z' },
    });
    expect(result.ok).toBe(true);
    expect(result.orderStatus).toBe('in_progress');
    expect(next.orders.find((o) => o.id === target.id)?.status).toBe('in_progress');
    expect(readyOrder).toBeDefined();
  });

  test('cancelling a pending balance order refunds balance and points', () => {
    const state = seed();
    const created = createCabinOrder(state);
    const orderId = created.result.id ?? '';
    const before = created.state.members.find((m) => m.id === 'm-001');
    expect(before?.balance).toBe(5952);
    const cancelled = applyAction(created.state, {
      type: 'SET_ORDER_STATUS',
      payload: { orderId, status: 'cancelled', at: '2026-12-27T03:00:00.000Z' },
    });
    expect(cancelled.result.ok).toBe(true);
    const after = cancelled.state.members.find((m) => m.id === 'm-001');
    expect(after?.balance).toBe(6420);
    expect(after?.points).toBe(3280);
    const order = cancelled.state.orders.find((o) => o.id === orderId);
    expect(order?.paid).toBe(false);
    expect(order?.status).toBe('cancelled');
    expect(getPackageSalesFor(cancelled.state, 'pkg-tsl-cabin').sold).toBe(
      getPackageSalesFor(state, 'pkg-tsl-cabin').sold,
    );
    const invalid = applyAction(cancelled.state, {
      type: 'SET_ORDER_STATUS',
      payload: { orderId, status: 'in_progress', at: '2026-12-27T03:10:00.000Z' },
    });
    expect(invalid.result.ok).toBe(false);
  });
});

describe('packages & appointments & settings', () => {
  const packageInput: PackageInput = {
    name: '特斯拉 · 冬季热管理特检',
    subtitle: '热泵 / 八通阀 / 冷却液 / 暖风效率',
    brands: ['tesla'],
    category: 'tesla_health',
    price: 299,
    originalPrice: 399,
    tag: '冬季限定',
    items: ['热泵数据流读取', '八通阀动作测试', '冷却液冰点检测'],
    active: true,
  };

  test('package create/update/toggle works and validation guards price', () => {
    const state = seed();
    const created = applyAction(state, {
      type: 'CREATE_PACKAGE',
      payload: { input: packageInput, at: '2026-12-27T03:00:00.000Z' },
    });
    expect(created.result.ok).toBe(true);
    expect(created.result.id).toBe('pkg-012');
    const pkg = created.state.packages.find((p) => p.id === 'pkg-012');
    expect(pkg?.checklist.length).toBeGreaterThan(0);
    expect(pkg?.active).toBe(true);

    const badPrice = applyAction(state, {
      type: 'CREATE_PACKAGE',
      payload: { input: { ...packageInput, price: 500, originalPrice: 399 }, at: '2026-12-27T03:00:00.000Z' },
    });
    expect(badPrice.result.ok).toBe(false);

    const updated = applyAction(created.state, {
      type: 'UPDATE_PACKAGE',
      payload: { id: 'pkg-012', changes: { price: 279, tag: '暖冬特惠' } },
    });
    expect(updated.result.ok).toBe(true);
    expect(updated.state.packages.find((p) => p.id === 'pkg-012')?.price).toBe(279);

    const toggled = applyAction(updated.state, {
      type: 'SET_PACKAGE_ACTIVE',
      payload: { id: 'pkg-012', active: false },
    });
    expect(toggled.state.packages.find((p) => p.id === 'pkg-012')?.active).toBe(false);

    const blocked = applyAction(toggled.state, {
      type: 'CREATE_ORDER',
      payload: {
        memberId: 'm-001',
        vehicleId: 'v-001',
        packageId: 'pkg-012',
        technicianId: 's-002',
        paymentMethod: 'wechat',
        discount: 0,
        notes: '',
        at: '2026-12-27T03:30:00.000Z',
      },
    });
    expect(blocked.result.ok).toBe(false);
    expect(blocked.result.error).toContain('已下架');
  });

  test('appointment creation and status transitions', () => {
    const state = seed();
    const input: Omit<AppointmentInput, 'at'> = {
      customerName: '测试预约',
      phone: '13800138099',
      vehicleLabel: '特斯拉 Model 3 · 京AD·T8899',
      serviceName: '特斯拉 · 空调净舱套餐',
      date: '2026-12-28',
      time: '11:00',
      durationMinutes: 60,
      technicianName: '李维',
      notes: '',
      source: 'phone',
    };
    const created = applyAction(state, {
      type: 'CREATE_APPOINTMENT',
      payload: { ...input, at: '2026-12-27T03:00:00.000Z' },
    });
    expect(created.result.ok).toBe(true);
    expect(created.result.id).toBe('ap-0010');
    const ap = created.state.appointments.find((a) => a.id === 'ap-0010');
    expect(ap?.status).toBe('booked');

    const arrived = applyAction(created.state, {
      type: 'SET_APPOINTMENT_STATUS',
      payload: { id: 'ap-0010', status: 'arrived' },
    });
    expect(arrived.result.ok).toBe(true);
    expect(arrived.state.appointments.find((a) => a.id === 'ap-0010')?.status).toBe('arrived');

    const completed = applyAction(arrived.state, {
      type: 'SET_APPOINTMENT_STATUS',
      payload: { id: 'ap-0010', status: 'completed' },
    });
    expect(completed.result.ok).toBe(true);
    const invalid = applyAction(completed.state, {
      type: 'SET_APPOINTMENT_STATUS',
      payload: { id: 'ap-0010', status: 'arrived' },
    });
    expect(invalid.result.ok).toBe(false);
  });

  test('appointment validation rejects missing name and package mismatch is not checked here', () => {
    const state = seed();
    const missing = applyAction(state, {
      type: 'CREATE_APPOINTMENT',
      payload: {
        customerName: ' ',
        phone: '13800138099',
        vehicleLabel: '',
        serviceName: '精养',
        date: '2026-12-28',
        time: '11:00',
        durationMinutes: 60,
        technicianName: '李维',
        notes: '',
        source: 'phone',
        at: '2026-12-27T03:00:00.000Z',
      },
    });
    expect(missing.result.ok).toBe(false);
    expect(missing.result.error).toContain('预约人');
  });

  test('settings actions update theme, notification prefs and store profile', () => {
    const state = seed();
    const dark = applyAction(state, { type: 'SET_THEME', payload: 'dark' });
    expect(dark.state.settings.theme).toBe('dark');
    const notif = applyAction(dark.state, {
      type: 'SET_NOTIFICATION',
      payload: { key: 'birthday', value: true },
    });
    expect(notif.state.settings.notifications.birthday).toBe(true);
    const store = applyAction(notif.state, {
      type: 'UPDATE_STORE',
      payload: { bays: 8, monthlyTarget: 150000, branch: '西北旺旗舰店' },
    });
    expect(store.state.settings.store.bays).toBe(8);
    expect(store.state.settings.store.monthlyTarget).toBe(150000);
    expect(store.state.settings.store.branch).toBe('西北旺旗舰店');
    expect(store.state.settings.theme).toBe('dark');
  });

  test('reset restores seed data and default light theme', () => {
    const state = seed();
    const dirty = applyAction(
      applyAction(state, { type: 'SET_THEME', payload: 'dark' }).state,
      { type: 'ADD_MEMBER', payload: sampleMemberInput },
    ).state;
    const reset = applyAction(dirty, { type: 'RESET_STATE', payload: { now: NOW.toISOString() } });
    expect(reset.state.members).toHaveLength(11);
    expect(reset.state.settings.theme).toBe('light');
    expect(reset.state.orders).toHaveLength(49);
  });
});

describe('search & utility helpers', () => {
  test('global search matches member name, plate, order id and package text', () => {
    const state = seed();
    expect(searchGlobal(state, '陈屿').members[0]?.member.id).toBe('m-001');
    expect(searchGlobal(state, '58217').members[0]?.member.id).toBe('m-001');
    expect(searchGlobal(state, 'WO-0049').orders[0]?.order.id).toBe('WO-0049');
    expect(searchGlobal(state, '热管理').packages.some((p) => p.id === 'pkg-tsl-thermal')).toBe(true);
    expect(searchGlobal(state, 'zzzz-none').members).toHaveLength(0);
    expect(searchGlobal(state, '   ').members).toHaveLength(0);
  });

  test('format and validation helpers', () => {
    expect(formatMoney(14528)).toBe('¥14,528');
    expect(formatPercent(96.4, 1)).toBe('96.4%');
    expect(monogram('何金良')).toBe('金良');
    expect(isPhone('13800138099')).toBe(true);
    expect(isPhone('12345')).toBe(false);
    expect(normalizePlate('京ad58217')).toBe('京AD·58217');
    expect(validatePlate('京AD·58217')).toBeNull();
    expect(validatePlate('ABC123')).toBeDefined();
    expect(validateVin('LRWYHCFS8PC184206')).toBeNull();
    expect(validateVin('LRWYHCFS8PC18420')).toBeDefined();
    expect(parseTags('黑卡，技术型, 黑卡 转介绍')).toEqual(['黑卡', '技术型', '转介绍']);
  });
});
