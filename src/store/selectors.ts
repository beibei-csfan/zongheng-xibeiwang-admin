import { BRAND_ORDER, BRANDS } from '../config/domainMeta';
import type {
  AdminState,
  Appointment,
  Member,
  Order,
  ServicePackage,
  Vehicle,
} from '../types/domain';
import { dayKey, dayKeyOffset, startOfDay, weekdayCN } from '../utils/date';
import { getTeslaAlerts, getTeslaStatus, type TeslaStatus } from '../utils/tesla';

export function isRevenueOrder(order: Order): boolean {
  return order.paid && order.status !== 'cancelled';
}

export function getMemberById(state: AdminState, id: string | undefined): Member | undefined {
  if (!id) return undefined;
  return state.members.find((member) => member.id === id);
}

export function getVehicleById(state: AdminState, id: string | undefined): Vehicle | undefined {
  if (!id) return undefined;
  return state.vehicles.find((vehicle) => vehicle.id === id);
}

export function getOrderById(state: AdminState, id: string | undefined): Order | undefined {
  if (!id) return undefined;
  return state.orders.find((order) => order.id === id);
}

export function getPackageById(state: AdminState, id: string | undefined): ServicePackage | undefined {
  if (!id) return undefined;
  return state.packages.find((pkg) => pkg.id === id);
}

export function getMemberVehicles(state: AdminState, memberId: string): Vehicle[] {
  return state.vehicles.filter((vehicle) => vehicle.memberId === memberId);
}

export function getMemberOrders(state: AdminState, memberId: string): Order[] {
  return state.orders
    .filter((order) => order.memberId === memberId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getOrderProgress(order: Order): { done: number; total: number; percent: number } {
  const total = order.checklist.length;
  const done = order.checklist.filter((item) => item.done).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export interface PackageSales {
  sold: number;
  revenue: number;
}

export function getPackageSales(state: AdminState): Record<string, PackageSales> {
  const map: Record<string, PackageSales> = {};
  for (const order of state.orders) {
    if (order.status === 'cancelled') continue;
    const current = map[order.packageId] ?? { sold: 0, revenue: 0 };
    current.sold += 1;
    current.revenue += order.amount;
    map[order.packageId] = current;
  }
  return map;
}

export function getPackageSalesFor(state: AdminState, packageId: string): PackageSales {
  return getPackageSales(state)[packageId] ?? { sold: 0, revenue: 0 };
}

export interface WeeklyPoint {
  key: string;
  label: string;
  value: number;
  isToday: boolean;
}

export interface BrandSlice {
  brand: Vehicle['brand'];
  label: string;
  en: string;
  count: number;
  pct: number;
  color: string;
  tint: string;
}

export interface HotPackageRow {
  pkg: ServicePackage;
  sold: number;
  revenue: number;
}

export interface DashboardMetrics {
  todayKey: string;
  todayRevenue: number;
  todayOrders: number;
  todayNewMembers: number;
  totalMembers: number;
  totalVehicles: number;
  teslaMembers: number;
  activeOrders: number;
  pendingOrders: number;
  inProgressOrders: number;
  readyOrders: number;
  inProgressList: Order[];
  readyList: Order[];
  todayAppointments: number;
  pendingAppointments: number;
  monthRevenue: number;
  monthlyTarget: number;
  targetProgress: number;
  weeklySeries: WeeklyPoint[];
  brandMix: BrandSlice[];
  hotPackages: HotPackageRow[];
  averageOrderValue: number;
}

export function getDashboardMetrics(state: AdminState, now: Date = new Date()): DashboardMetrics {
  const today = dayKey(now);
  const year = now.getFullYear();
  const month = now.getMonth();

  const todayOrdersAll = state.orders.filter((order) => {
    const created = new Date(order.createdAt);
    return dayKey(created) === today && order.status !== 'cancelled';
  });
  const todayRevenueOrders = todayOrdersAll.filter(isRevenueOrder);
  const todayRevenue = todayRevenueOrders.reduce((sum, order) => sum + order.amount, 0);

  const activeStatuses: Order['status'][] = ['pending', 'in_progress', 'ready'];
  const active = state.orders
    .filter((order) => activeStatuses.includes(order.status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const inProgressList = active.filter((order) => order.status === 'in_progress');
  const readyList = active.filter((order) => order.status === 'ready');

  const todayAppointments = state.appointments.filter(
    (item) => item.date === today && item.status !== 'cancelled',
  );
  const pendingAppointments = todayAppointments.filter((item) => item.status === 'booked').length;

  const monthOrders = state.orders.filter((order) => {
    if (!isRevenueOrder(order)) return false;
    const created = new Date(order.createdAt);
    return created.getFullYear() === year && created.getMonth() === month;
  });
  const monthRevenue = monthOrders.reduce((sum, order) => sum + order.amount, 0);
  const monthlyTarget = state.settings.store.monthlyTarget;
  const targetProgress = monthlyTarget > 0 ? Math.min(100, Math.round((monthRevenue / monthlyTarget) * 100)) : 0;

  const weeklySeries: WeeklyPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    const key = dayKey(date);
    const value = state.orders
      .filter((order) => isRevenueOrder(order) && dayKey(new Date(order.createdAt)) === key)
      .reduce((sum, order) => sum + order.amount, 0);
    weeklySeries.push({
      key,
      label: offset === 0 ? '今天' : weekdayCN(date),
      value,
      isToday: offset === 0,
    });
  }

  const brandCounts = new Map<Vehicle['brand'], number>();
  for (const vehicle of state.vehicles) {
    brandCounts.set(vehicle.brand, (brandCounts.get(vehicle.brand) ?? 0) + 1);
  }
  const totalVehicles = state.vehicles.length;
  const brandMix: BrandSlice[] = BRAND_ORDER.map((brand) => {
    const count = brandCounts.get(brand) ?? 0;
    const meta = BRANDS[brand];
    return {
      brand,
      label: meta.label,
      en: meta.en,
      count,
      pct: totalVehicles > 0 ? Math.round((count / totalVehicles) * 100) : 0,
      color: meta.color,
      tint: meta.tint,
    };
  })
    .filter((slice) => slice.count > 0)
    .sort((a, b) => b.count - a.count);

  const sales = getPackageSales(state);
  const hotPackages: HotPackageRow[] = state.packages
    .filter((pkg) => pkg.active)
    .map((pkg) => ({
      pkg,
      sold: sales[pkg.id]?.sold ?? 0,
      revenue: sales[pkg.id]?.revenue ?? 0,
    }))
    .sort((a, b) => b.sold - a.sold || Number(Boolean(b.pkg.featured)) - Number(Boolean(a.pkg.featured)));

  const teslaVehicleCount = state.vehicles.filter((vehicle) => vehicle.brand === 'tesla').length;

  return {
    todayKey: today,
    todayRevenue,
    todayOrders: todayOrdersAll.length,
    todayNewMembers: state.members.filter((member) => dayKey(new Date(member.joinedAt)) === today).length,
    totalMembers: state.members.length,
    totalVehicles,
    teslaMembers: teslaVehicleCount,
    activeOrders: active.length,
    pendingOrders: active.filter((order) => order.status === 'pending').length,
    inProgressOrders: inProgressList.length,
    readyOrders: readyList.length,
    inProgressList,
    readyList,
    todayAppointments: todayAppointments.length,
    pendingAppointments,
    monthRevenue,
    monthlyTarget,
    targetProgress,
    weeklySeries,
    brandMix,
    hotPackages,
    averageOrderValue: todayRevenueOrders.length > 0 ? Math.round(todayRevenue / todayRevenueOrders.length) : 0,
  };
}

export interface TeslaFleetRow {
  vehicle: Vehicle;
  member: Member;
  status: TeslaStatus;
}

export function getTeslaFleet(state: AdminState): TeslaFleetRow[] {
  const rows: TeslaFleetRow[] = [];
  for (const vehicle of state.vehicles) {
    if (!vehicle.tesla) continue;
    const member = getMemberById(state, vehicle.memberId);
    if (!member) continue;
    rows.push({ vehicle, member, status: getTeslaStatus(vehicle) });
  }
  const weight: Record<TeslaStatus['level'], number> = { critical: 0, attention: 1, healthy: 2 };
  return rows.sort((a, b) => weight[a.status.level] - weight[b.status.level] || (a.vehicle.tesla?.batterySoh ?? 0) - (b.vehicle.tesla?.batterySoh ?? 0));
}

export function getAppointmentsForDate(state: AdminState, dateKeyValue: string): Appointment[] {
  return state.appointments
    .filter((item) => item.date === dateKeyValue && item.status !== 'cancelled')
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function getAppointmentDates(state: AdminState, now: Date): string[] {
  const keys = new Set<string>();
  for (let offset = 0; offset <= 6; offset += 1) keys.add(dayKeyOffset(now, offset));
  for (const item of state.appointments) {
    if (item.status !== 'cancelled') keys.add(item.date);
  }
  return [...keys].sort();
}

export function getSortedAppointments(
  state: AdminState,
  options: { includeCancelled?: boolean; fromDate?: string } = {},
): Appointment[] {
  return state.appointments
    .filter((item) => (options.includeCancelled ? true : item.status !== 'cancelled'))
    .filter((item) => (options.fromDate ? item.date >= options.fromDate : true))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

export interface AdminNotification {
  id: string;
  kind: 'order' | 'appointment' | 'tesla';
  tone: 'volt' | 'amber' | 'red' | 'blue';
  title: string;
  detail: string;
  to: string;
}

export function getNotifications(state: AdminState, now: Date = new Date()): AdminNotification[] {
  const list: AdminNotification[] = [];
  const today = dayKey(now);
  const ready = state.orders.filter((order) => order.status === 'ready');
  for (const order of ready) {
    const member = getMemberById(state, order.memberId);
    const vehicle = getVehicleById(state, order.vehicleId);
    list.push({
      id: `ready-${order.id}`,
      kind: 'order',
      tone: 'blue',
      title: '待交付 · 可通知车主提车',
      detail: `${member?.name ?? '会员'} · ${vehicle?.plate ?? '车辆'} · ${order.packageName}`,
      to: `/orders/${order.id}`,
    });
  }
  const bookedToday = state.appointments
    .filter((item) => item.date === today && item.status === 'booked')
    .sort((a, b) => a.time.localeCompare(b.time));
  if (bookedToday.length > 0) {
    const first = bookedToday[0];
    if (first) {
      list.push({
        id: `appointment-${today}`,
        kind: 'appointment',
        tone: 'amber',
        title: `今日预约 · ${bookedToday.length} 位车主待到店`,
        detail: `下一位 ${first.time} ${first.customerName} · ${first.vehicleLabel}`,
        to: '/appointments',
      });
    }
  }
  const fleet = getTeslaFleet(state);
  for (const row of fleet) {
    const alerts = getTeslaAlerts(row.vehicle);
    const danger = alerts.find((alert) => alert.level === 'danger');
    const top = danger ?? alerts[0];
    if (!top) continue;
    list.push({
      id: `tesla-${row.vehicle.id}-${top.id}`,
      kind: 'tesla',
      tone: top.level === 'danger' ? 'red' : 'amber',
      title: `特斯拉 · ${top.title}`,
      detail: `${row.member.name} · ${row.vehicle.plate} · ${top.detail}`,
      to: `/members/${row.member.id}`,
    });
  }
  return list.slice(0, 8);
}

export interface GlobalSearchResult {
  members: Array<{ member: Member; vehicle?: Vehicle }>;
  orders: Array<{ order: Order; member?: Member; vehicle?: Vehicle }>;
  packages: ServicePackage[];
}

export function searchGlobal(state: AdminState, rawQuery: string): GlobalSearchResult {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return { members: [], orders: [], packages: [] };
  const compact = query.replace(/[\s·.\-]/g, '');
  const matches = (text: string) => text.toLowerCase().includes(query) || text.toLowerCase().replace(/[\s·.\-]/g, '').includes(compact);

  const members: GlobalSearchResult['members'] = [];
  for (const member of state.members) {
    const vehicles = getMemberVehicles(state, member.id);
    const hit = matches(member.name) || matches(member.phone) || vehicles.some((vehicle) => matches(vehicle.plate) || matches(vehicle.model));
    if (hit) {
      const vehicle =
        vehicles.find((item) => matches(item.plate) || matches(item.model)) ?? vehicles[0];
      members.push({ member, ...(vehicle ? { vehicle } : {}) });
    }
  }

  const orders: GlobalSearchResult['orders'] = [];
  for (const order of state.orders) {
    const member = getMemberById(state, order.memberId);
    const vehicle = getVehicleById(state, order.vehicleId);
    const hit =
      matches(order.id) ||
      matches(order.packageName) ||
      (member ? matches(member.name) || matches(member.phone) : false) ||
      (vehicle ? matches(vehicle.plate) : false);
    if (hit) orders.push({ order, ...(member ? { member } : {}), ...(vehicle ? { vehicle } : {}) });
  }

  const packages = state.packages.filter(
    (pkg) => matches(pkg.name) || matches(pkg.subtitle) || matches(pkg.tag ?? '') || matches(pkg.items.join(' ')),
  );

  return {
    members: members.slice(0, 5),
    orders: orders.slice(0, 5),
    packages: packages.slice(0, 4),
  };
}

export function getTodayAppointmentsSorted(state: AdminState, now: Date): Appointment[] {
  const today = dayKey(now);
  const orderWeight: Record<Appointment['status'], number> = { arrived: 0, booked: 1, completed: 2, cancelled: 3 };
  return state.appointments
    .filter((item) => item.date === today && item.status !== 'cancelled')
    .sort((a, b) => a.time.localeCompare(b.time) || orderWeight[a.status] - orderWeight[b.status]);
}

export function getLast7DayWindow(now: Date): { start: Date; end: Date } {
  return { start: startOfDay(new Date(now.getTime() - 6 * 86400000)), end: now };
}
