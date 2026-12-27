import { DEFAULT_CHECKLISTS } from '../config/domainMeta';
import { createSeedState } from '../data/seed';
import type {
  ActionResult,
  AdminAction,
  AdminState,
  Appointment,
  AppointmentStatus,
  ChecklistItem,
  Member,
  Order,
  OrderEvent,
  OrderStatus,
  PaymentMethod,
  ServicePackage,
  TeslaHealth,
  Vehicle,
  VehicleInput,
} from '../types/domain';
import { dayKey, dayKeyOffset } from '../utils/date';
import { normalizePlate, normalizeVin } from '../utils/validation';

export interface ApplyResult {
  state: AdminState;
  result: ActionResult;
}

const ok = (extra: Omit<ActionResult, 'ok'> = {}): ActionResult => ({ ok: true, ...extra });
const fail = (error: string): ActionResult => ({ ok: false, error });

function requireText(value: string, label: string): string | null {
  return value.trim() ? null : `${label}不能为空`;
}

export function buildTeslaHealth(
  input: Partial<TeslaHealth> | undefined,
  year: number,
  fallbackDate: string,
): TeslaHealth {
  const normalTires: [number, number, number, number] = [2.9, 2.9, 2.9, 2.9];
  const tires = input?.tirePressure && input.tirePressure.length === 4 ? input.tirePressure : normalTires;
  const hasHeatPump = year >= 2021;
  const lithiumLv = year >= 2022;
  return {
    batterySoh: input?.batterySoh ?? 98,
    rangeKm: input?.rangeKm ?? 450,
    softwareVersion: input?.softwareVersion?.trim() || '2026.44.25',
    tirePressure: tires,
    tireTreadMm: input?.tireTreadMm ?? 7.2,
    brakeFluidMoisturePct: input?.brakeFluidMoisturePct ?? 0.8,
    cabinFilterDueDays: input?.cabinFilterDueDays ?? 150,
    desiccantDueDays: input?.desiccantDueDays ?? 300,
    lvBattery: input?.lvBattery?.trim() || (lithiumLv ? '16V 锂电 · 健康' : '12V 铅酸 · 建议检测'),
    lvBatteryVoltage: input?.lvBatteryVoltage ?? (lithiumLv ? 15.3 : 12.1),
    chargePortTempC: input?.chargePortTempC ?? 22,
    cellDeltaMv: input?.cellDeltaMv ?? 12,
    insulationMOhm: input?.insulationMOhm ?? 32,
    heatPump: input?.heatPump ?? hasHeatPump,
    lastBmsCheck: input?.lastBmsCheck ?? fallbackDate,
  };
}

function buildVehicleRecord(
  id: string,
  memberId: string,
  input: VehicleInput,
  defaultServiceDate: string,
): Vehicle {
  const year = Number.isFinite(input.year) ? Math.round(input.year) : new Date().getFullYear();
  const base: Vehicle = {
    id,
    memberId,
    brand: input.brand,
    model: input.model.trim(),
    year,
    plate: normalizePlate(input.plate),
    vin: normalizeVin(input.vin),
    color: input.color.trim() || '未填写',
    mileage: Number.isFinite(input.mileage) ? Math.max(0, Math.round(input.mileage)) : 0,
    nextServiceDate: input.nextServiceDate || defaultServiceDate,
    nextServiceNote: input.nextServiceNote.trim() || '常规检查',
  };
  if (input.brand === 'tesla') {
    return { ...base, tesla: buildTeslaHealth(input.tesla, year, dayKey(new Date())) };
  }
  return base;
}

const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['in_progress', 'cancelled'],
  in_progress: ['ready'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
};

const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  booked: ['arrived', 'completed', 'cancelled'],
  arrived: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

function defaultStatusNote(status: OrderStatus): string {
  switch (status) {
    case 'in_progress':
      return '车辆已接车，开始施工';
    case 'ready':
      return '施工完成，终检通过，待交付';
    case 'completed':
      return '已交付车主，服务归档';
    case 'cancelled':
      return '订单已取消';
    case 'pending':
      return '开单 · 待接车';
  }
}

function pushEvent(events: OrderEvent[], status: OrderStatus, at: string, note: string): OrderEvent[] {
  return [...events, { status, at, note }];
}

export function applyAction(state: AdminState, action: AdminAction): ApplyResult {
  switch (action.type) {
    case 'ADD_MEMBER': {
      const input = action.payload;
      const basicError =
        requireText(input.name, '会员姓名') ||
        requireText(input.phone, '手机号') ||
        requireText(input.vehicle.model, '车型') ||
        requireText(input.vehicle.plate, '车牌号');
      if (basicError) return { state, result: fail(basicError) };
      const phone = input.phone.replace(/\s+/g, '');
      if (state.members.some((member) => member.phone === phone)) {
        return { state, result: fail('该手机号已建档，可直接搜索该会员') };
      }
      const plate = normalizePlate(input.vehicle.plate);
      if (state.vehicles.some((vehicle) => vehicle.plate === plate)) {
        return { state, result: fail('该车牌已存在车辆档案，请直接为会员添加车辆') };
      }
      const nowIso = new Date().toISOString();
      const memberId = `m-${String(state.nextSeq.member).padStart(3, '0')}`;
      const vehicleId = `v-${String(state.nextSeq.vehicle).padStart(3, '0')}`;
      const member: Member = {
        id: memberId,
        name: input.name.trim(),
        phone,
        tier: input.tier,
        balance: Number.isFinite(input.balance) ? Math.max(0, Math.round(input.balance ?? 0)) : 0,
        points: 0,
        joinedAt: nowIso,
        status: 'active',
        tags: input.tags,
        notes: input.notes.trim(),
      };
      const vehicle = buildVehicleRecord(
        vehicleId,
        memberId,
        { ...input.vehicle, plate, nextServiceDate: input.vehicle.nextServiceDate || dayKeyOffset(new Date(), 30) },
        dayKeyOffset(new Date(), 30),
      );
      return {
        state: {
          ...state,
          members: [member, ...state.members],
          vehicles: [vehicle, ...state.vehicles],
          nextSeq: {
            ...state.nextSeq,
            member: state.nextSeq.member + 1,
            vehicle: state.nextSeq.vehicle + 1,
          },
        },
        result: ok({ id: memberId }),
      };
    }

    case 'UPDATE_MEMBER': {
      const { id } = action.payload;
      let changes = action.payload.changes;
      const target = state.members.find((member) => member.id === id);
      if (!target) return { state, result: fail('未找到该会员') };
      if (changes.name !== undefined && !changes.name.trim()) {
        return { state, result: fail('会员姓名不能为空') };
      }
      if (changes.phone !== undefined) {
        const phone = changes.phone.replace(/\s+/g, '');
        if (!phone) return { state, result: fail('手机号不能为空') };
        if (state.members.some((member) => member.id !== id && member.phone === phone)) {
          return { state, result: fail('该手机号已被其他会员使用') };
        }
        changes = { ...changes, phone };
      }
      if (changes.name !== undefined) changes = { ...changes, name: changes.name.trim() };
      if (changes.notes !== undefined) changes = { ...changes, notes: changes.notes.trim() };
      const nextMembers = state.members.map((member) =>
        member.id === id ? { ...member, ...changes } : member,
      );
      return { state: { ...state, members: nextMembers }, result: ok({ id }) };
    }

    case 'TOP_UP': {
      const { memberId, amount, paymentMethod } = action.payload;
      const target = state.members.find((member) => member.id === memberId);
      if (!target) return { state, result: fail('未找到该会员') };
      if (!Number.isFinite(amount) || amount <= 0) {
        return { state, result: fail('请输入大于 0 的储值金额') };
      }
      if (paymentMethod === 'balance') {
        return { state, result: fail('储值请选择微信、支付宝或银行卡') };
      }
      const rounded = Math.round(amount);
      const points = Math.floor(rounded / 10);
      const nextMembers = state.members.map((member) =>
        member.id === memberId
          ? { ...member, balance: member.balance + rounded, points: member.points + points }
          : member,
      );
      return { state: { ...state, members: nextMembers }, result: ok({ id: memberId }) };
    }

    case 'ADD_VEHICLE': {
      const { memberId, vehicle } = action.payload;
      const member = state.members.find((item) => item.id === memberId);
      if (!member) return { state, result: fail('未找到该会员') };
      const basicError = requireText(vehicle.model, '车型') || requireText(vehicle.plate, '车牌号');
      if (basicError) return { state, result: fail(basicError) };
      const plate = normalizePlate(vehicle.plate);
      if (state.vehicles.some((item) => item.plate === plate)) {
        return { state, result: fail('该车牌已存在车辆档案') };
      }
      const vehicleId = `v-${String(state.nextSeq.vehicle).padStart(3, '0')}`;
      const record = buildVehicleRecord(
        vehicleId,
        memberId,
        { ...vehicle, plate, nextServiceDate: vehicle.nextServiceDate || dayKeyOffset(new Date(), 30) },
        dayKeyOffset(new Date(), 30),
      );
      return {
        state: {
          ...state,
          vehicles: [...state.vehicles, record],
          nextSeq: { ...state.nextSeq, vehicle: state.nextSeq.vehicle + 1 },
        },
        result: ok({ id: vehicleId }),
      };
    }

    case 'CREATE_ORDER': {
      const input = action.payload;
      const member = state.members.find((item) => item.id === input.memberId);
      if (!member) return { state, result: fail('请选择会员') };
      const vehicle = state.vehicles.find((item) => item.id === input.vehicleId);
      if (!vehicle || vehicle.memberId !== member.id) return { state, result: fail('请选择该会员名下的车辆') };
      const pkg = state.packages.find((item) => item.id === input.packageId);
      if (!pkg) return { state, result: fail('请选择套餐') };
      if (!pkg.active) return { state, result: fail('该套餐已下架，无法开单') };
      if (!pkg.brands.includes(vehicle.brand)) {
        return { state, result: fail('该套餐不适用于当前车型品牌，请重新选择') };
      }
      const tech = state.staff.find((item) => item.id === input.technicianId);
      if (!tech) return { state, result: fail('请选择施工技师') };
      const discount = Number.isFinite(input.discount) ? Math.max(0, Math.round(input.discount)) : 0;
      if (discount > pkg.price) return { state, result: fail('优惠金额不能高于套餐价格') };
      const amount = Math.max(0, pkg.price - discount);
      if (input.paymentMethod === 'balance' && member.balance < amount) {
        return {
          state,
          result: fail(`会员余额不足：当前可用 ¥${member.balance.toLocaleString('zh-CN')}，需支付 ¥${amount.toLocaleString('zh-CN')}`),
        };
      }
      const seq = state.nextSeq.order;
      const orderId = `WO-${String(seq).padStart(4, '0')}`;
      const checklist: ChecklistItem[] = (pkg.checklist.length > 0 ? pkg.checklist : DEFAULT_CHECKLISTS[pkg.category]).map(
        (label, index) => ({ id: `${orderId}-c${index + 1}`, label, done: false }),
      );
      const order: Order = {
        id: orderId,
        memberId: member.id,
        vehicleId: vehicle.id,
        packageId: pkg.id,
        packageName: pkg.name,
        packageCategory: pkg.category,
        listAmount: pkg.price,
        originalAmount: pkg.originalPrice,
        discount,
        amount,
        status: 'pending',
        technicianId: tech.id,
        technicianName: tech.name,
        createdAt: input.at,
        scheduledAt: input.at,
        paymentMethod: input.paymentMethod,
        paid: true,
        pointsEarned: Math.floor(amount / 10),
        notes: input.notes.trim(),
        checklist,
        events: [{ status: 'pending', at: input.at, note: '开单 · 已收款，等待接车' }],
      };
      const nextMembers =
        input.paymentMethod === 'balance'
          ? state.members.map((item) =>
              item.id === member.id
                ? {
                    ...item,
                    balance: item.balance - amount,
                    points: item.points + Math.floor(amount / 10),
                  }
                : item,
            )
          : state.members.map((item) =>
              item.id === member.id
                ? { ...item, points: item.points + Math.floor(amount / 10) }
                : item,
            );
      return {
        state: {
          ...state,
          members: nextMembers,
          orders: [order, ...state.orders],
          nextSeq: { ...state.nextSeq, order: seq + 1 },
        },
        result: ok({ id: orderId }),
      };
    }

    case 'TOGGLE_CHECKLIST': {
      const { orderId, itemId, at } = action.payload;
      const order = state.orders.find((item) => item.id === orderId);
      if (!order) return { state, result: fail('未找到该工单') };
      if (order.status === 'completed' || order.status === 'cancelled') {
        return { state, result: fail('已完成或已取消的工单不可修改施工项') };
      }
      if (!order.checklist.some((item) => item.id === itemId)) {
        return { state, result: fail('未找到该施工项') };
      }
      const checklist = order.checklist.map((item) =>
        item.id === itemId
          ? { ...item, done: !item.done, ...(item.done ? {} : { doneAt: at }) }
          : item,
      );
      const anyDone = checklist.some((item) => item.done);
      const allDone = checklist.every((item) => item.done);
      let nextStatus: OrderStatus = order.status;
      let events = order.events;
      if (allDone && (order.status === 'pending' || order.status === 'in_progress')) {
        nextStatus = 'ready';
        events = pushEvent(events, 'ready', at, '全部施工项完成，已转待交付');
      } else if (anyDone && order.status === 'pending') {
        nextStatus = 'in_progress';
        events = pushEvent(events, 'in_progress', at, '首项施工确认，自动开始施工');
      } else if (!allDone && order.status === 'ready') {
        nextStatus = 'in_progress';
        events = pushEvent(events, 'in_progress', at, '复核施工项，退回施工中');
      }
      const nextOrder: Order = { ...order, checklist, status: nextStatus, events };
      return {
        state: { ...state, orders: state.orders.map((item) => (item.id === orderId ? nextOrder : item)) },
        result: ok({ id: orderId, orderStatus: nextStatus }),
      };
    }

    case 'SET_ORDER_STATUS': {
      const { orderId, status, at } = action.payload;
      const order = state.orders.find((item) => item.id === orderId);
      if (!order) return { state, result: fail('未找到该工单') };
      if (order.status === status) return { state, result: ok({ id: orderId, orderStatus: status }) };
      if (!ORDER_TRANSITIONS[order.status].includes(status)) {
        return { state, result: fail(`不允许从「${order.status}」流转到「${status}」`) };
      }
      const events = pushEvent(order.events, status, at, action.payload.note ?? defaultStatusNote(status));
      let nextMembers = state.members;
      if (status === 'cancelled') {
        if (order.paymentMethod === 'balance') {
          nextMembers = state.members.map((member) =>
            member.id === order.memberId
              ? {
                  ...member,
                  balance: member.balance + order.amount,
                  points: Math.max(0, member.points - order.pointsEarned),
                }
              : member,
          );
        } else {
          nextMembers = state.members.map((member) =>
            member.id === order.memberId
              ? { ...member, points: Math.max(0, member.points - order.pointsEarned) }
              : member,
          );
        }
      }
      const nextOrder: Order = {
        ...order,
        status,
        events,
        paid: status === 'cancelled' ? false : order.paid,
        ...(status === 'completed' ? { completedAt: at } : {}),
      };
      return {
        state: {
          ...state,
          members: nextMembers,
          orders: state.orders.map((item) => (item.id === orderId ? nextOrder : item)),
        },
        result: ok({ id: orderId, orderStatus: status }),
      };
    }

    case 'CREATE_PACKAGE': {
      const input = action.payload.input;
      const basicError =
        requireText(input.name, '套餐名称') ||
        requireText(input.subtitle, '副标题') ||
        (input.items.length === 0 ? '至少添加 1 项服务内容' : null) ||
        (input.brands.length === 0 ? '至少选择一个适用品牌' : null);
      if (basicError) return { state, result: fail(basicError) };
      if (!Number.isFinite(input.price) || input.price < 0) return { state, result: fail('套餐价格需大于等于 0') };
      if (!Number.isFinite(input.originalPrice) || input.originalPrice < input.price) {
        return { state, result: fail('原价不能低于套餐价') };
      }
      const seq = state.nextSeq.package;
      const id = `pkg-${String(seq).padStart(3, '0')}`;
      const checklist =
        input.checklist && input.checklist.length > 0
          ? input.checklist
          : DEFAULT_CHECKLISTS[input.category];
      const pkg: ServicePackage = {
        id,
        name: input.name.trim(),
        subtitle: input.subtitle.trim(),
        brands: input.brands,
        category: input.category,
        price: Math.round(input.price),
        originalPrice: Math.round(input.originalPrice),
        ...(input.tag?.trim() ? { tag: input.tag.trim() } : {}),
        items: input.items,
        checklist,
        active: input.active,
        featured: false,
        ...(input.validDays && input.validDays > 0 ? { validDays: Math.round(input.validDays) } : {}),
        createdAt: action.payload.at,
      };
      return {
        state: {
          ...state,
          packages: [pkg, ...state.packages],
          nextSeq: { ...state.nextSeq, package: seq + 1 },
        },
        result: ok({ id }),
      };
    }

    case 'UPDATE_PACKAGE': {
      const { id, changes } = action.payload;
      const target = state.packages.find((pkg) => pkg.id === id);
      if (!target) return { state, result: fail('未找到该套餐') };
      if (changes.price !== undefined && (!Number.isFinite(changes.price) || changes.price < 0)) {
        return { state, result: fail('套餐价格需大于等于 0') };
      }
      const nextPrice = changes.price ?? target.price;
      const nextOriginal = changes.originalPrice ?? target.originalPrice;
      if (nextOriginal < nextPrice) return { state, result: fail('原价不能低于套餐价') };
      if (changes.name !== undefined && !changes.name.trim()) return { state, result: fail('套餐名称不能为空') };
      if (changes.items !== undefined && changes.items.length === 0) return { state, result: fail('至少保留 1 项服务内容') };
      if (changes.brands !== undefined && changes.brands.length === 0) return { state, result: fail('至少选择一个适用品牌') };
      const nextPkg: ServicePackage = {
        ...target,
        ...changes,
        id: target.id,
        featured: target.featured,
        createdAt: target.createdAt,
        price: Math.round(nextPrice),
        originalPrice: Math.round(nextOriginal),
        ...(changes.name !== undefined ? { name: changes.name.trim() } : {}),
        ...(changes.subtitle !== undefined ? { subtitle: changes.subtitle.trim() } : {}),
        ...(changes.checklist !== undefined && changes.checklist.length === 0
          ? { checklist: DEFAULT_CHECKLISTS[changes.category ?? target.category] }
          : {}),
      };
      return {
        state: { ...state, packages: state.packages.map((pkg) => (pkg.id === id ? nextPkg : pkg)) },
        result: ok({ id }),
      };
    }

    case 'SET_PACKAGE_ACTIVE': {
      const { id, active } = action.payload;
      if (!state.packages.some((pkg) => pkg.id === id)) return { state, result: fail('未找到该套餐') };
      return {
        state: {
          ...state,
          packages: state.packages.map((pkg) => (pkg.id === id ? { ...pkg, active } : pkg)),
        },
        result: ok({ id }),
      };
    }

    case 'CREATE_APPOINTMENT': {
      const input = action.payload;
      const basicError =
        requireText(input.customerName, '预约人') ||
        requireText(input.phone, '手机号') ||
        requireText(input.serviceName, '服务项目') ||
        requireText(input.date, '预约日期') ||
        requireText(input.time, '预约时间');
      if (basicError) return { state, result: fail(basicError) };
      if (input.memberId) {
        const member = state.members.find((item) => item.id === input.memberId);
        if (!member) return { state, result: fail('预约会员不存在') };
      }
      const seq = state.nextSeq.appointment;
      const id = `ap-${String(seq).padStart(4, '0')}`;
      const appointment: Appointment = {
        id,
        ...(input.memberId ? { memberId: input.memberId } : {}),
        customerName: input.customerName.trim(),
        phone: input.phone.replace(/\s+/g, ''),
        ...(input.vehicleId ? { vehicleId: input.vehicleId } : {}),
        vehicleLabel: input.vehicleLabel.trim() || '到店后登记车辆',
        ...(input.packageId ? { packageId: input.packageId } : {}),
        serviceName: input.serviceName.trim(),
        date: input.date,
        time: input.time,
        durationMinutes: input.durationMinutes > 0 ? Math.round(input.durationMinutes) : 60,
        technicianName: input.technicianName,
        status: 'booked',
        notes: input.notes.trim(),
        source: input.source,
        createdAt: input.at,
      };
      return {
        state: {
          ...state,
          appointments: [appointment, ...state.appointments],
          nextSeq: { ...state.nextSeq, appointment: seq + 1 },
        },
        result: ok({ id }),
      };
    }

    case 'SET_APPOINTMENT_STATUS': {
      const { id, status } = action.payload;
      const target = state.appointments.find((item) => item.id === id);
      if (!target) return { state, result: fail('未找到该预约') };
      if (target.status === status) return { state, result: ok({ id }) };
      if (!APPOINTMENT_TRANSITIONS[target.status].includes(status)) {
        return { state, result: fail('当前预约状态不可变更，请刷新后重试') };
      }
      return {
        state: {
          ...state,
          appointments: state.appointments.map((item) =>
            item.id === id ? { ...item, status } : item,
          ),
        },
        result: ok({ id }),
      };
    }

    case 'SET_THEME': {
      if (action.payload !== 'light' && action.payload !== 'dark') {
        return { state, result: fail('不支持的主题模式') };
      }
      return {
        state: { ...state, settings: { ...state.settings, theme: action.payload } },
        result: ok(),
      };
    }

    case 'SET_NOTIFICATION': {
      const { key, value } = action.payload;
      return {
        state: {
          ...state,
          settings: {
            ...state.settings,
            notifications: { ...state.settings.notifications, [key]: value },
          },
        },
        result: ok(),
      };
    }

    case 'UPDATE_STORE': {
      const {
        name,
        branch,
        address,
        phone,
        hours,
        bays,
        monthlyTarget,
      } = action.payload;
      const nextStore = {
        ...state.settings.store,
        ...(name !== undefined ? { name: name.trim() || state.settings.store.name } : {}),
        ...(branch !== undefined ? { branch: branch.trim() || state.settings.store.branch } : {}),
        ...(address !== undefined ? { address: address.trim() || state.settings.store.address } : {}),
        ...(phone !== undefined ? { phone: phone.trim() || state.settings.store.phone } : {}),
        ...(hours !== undefined ? { hours: hours.trim() || state.settings.store.hours } : {}),
        ...(bays !== undefined && Number.isFinite(bays) && bays > 0 ? { bays: Math.round(bays) } : {}),
        ...(monthlyTarget !== undefined && Number.isFinite(monthlyTarget) && monthlyTarget > 0
          ? { monthlyTarget: Math.round(monthlyTarget) }
          : {}),
      };
      return {
        state: { ...state, settings: { ...state.settings, store: nextStore } },
        result: ok(),
      };
    }

    case 'RESET_STATE': {
      const date = new Date(action.payload.now);
      const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
      return { state: createSeedState(safeDate), result: ok() };
    }

    default: {
      const exhaustive: never = action;
      return { state, result: fail(`未知操作：${String(exhaustive)}`) };
    }
  }
}

export function nextOrderIdFor(state: AdminState): string {
  return `WO-${String(state.nextSeq.order).padStart(4, '0')}`;
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function allowedPaymentMethods(): PaymentMethod[] {
  return ['balance', 'wechat', 'alipay', 'card', 'corporate'];
}
