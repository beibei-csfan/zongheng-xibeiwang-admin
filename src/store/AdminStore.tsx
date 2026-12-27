import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createSeedState } from '../data/seed';
import type {
  ActionResult,
  AddMemberInput,
  AdminState,
  AppointmentInput,
  AppointmentStatus,
  CreateOrderInput,
  MemberStatus,
  NotificationPrefs,
  OrderStatus,
  PackageInput,
  StoreProfile,
  ThemeMode,
  UpdateMemberInput,
  VehicleInput,
} from '../types/domain';
import { applyAction } from './reducer';

export const STORAGE_KEY = 'zhzc-xibei-admin-v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAdminState(value: unknown): value is AdminState {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  const arrays = ['members', 'vehicles', 'packages', 'orders', 'appointments', 'staff'];
  if (!arrays.every((key) => Array.isArray(value[key]))) return false;
  if (!isRecord(value.settings) || !isRecord(value.nextSeq)) return false;
  const settings = value.settings;
  if (settings.theme !== 'light' && settings.theme !== 'dark') return false;
  if (!isRecord(settings.store) || !isRecord(settings.notifications)) return false;
  return true;
}

export function loadAdminState(now: Date = new Date()): AdminState {
  if (typeof window === 'undefined') return createSeedState(now);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState(now);
    const parsed: unknown = JSON.parse(raw);
    if (isAdminState(parsed)) return parsed;
    console.warn('[admin-store] 本地数据版本不匹配，已使用最新演示数据初始化');
  } catch (error) {
    console.warn('[admin-store] 读取本地数据失败，已使用演示数据', error);
  }
  return createSeedState(now);
}

export function clearAdminStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('[admin-store] 清理本地数据失败', error);
  }
}

export interface AdminStoreValue {
  state: AdminState;
  addMember: (input: AddMemberInput) => ActionResult;
  updateMember: (id: string, changes: UpdateMemberInput) => ActionResult;
  topUp: (memberId: string, amount: number, paymentMethod: CreateOrderInput['paymentMethod']) => ActionResult;
  addVehicle: (memberId: string, vehicle: VehicleInput) => ActionResult;
  createOrder: (input: Omit<CreateOrderInput, 'at'>) => ActionResult;
  toggleChecklist: (orderId: string, itemId: string) => ActionResult;
  setOrderStatus: (orderId: string, status: OrderStatus, note?: string) => ActionResult;
  createPackage: (input: PackageInput) => ActionResult;
  updatePackage: (id: string, changes: Partial<PackageInput>) => ActionResult;
  setPackageActive: (id: string, active: boolean) => ActionResult;
  createAppointment: (input: Omit<AppointmentInput, 'at'>) => ActionResult;
  setAppointmentStatus: (id: string, status: AppointmentStatus) => ActionResult;
  setTheme: (theme: ThemeMode) => void;
  setNotification: (key: keyof NotificationPrefs, value: boolean) => void;
  updateStore: (changes: Partial<StoreProfile>) => ActionResult;
  resetData: () => void;
  updateMemberStatus: (id: string, status: MemberStatus) => ActionResult;
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AdminState>(() => loadAdminState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const commit = useCallback((action: Parameters<typeof applyAction>[1]): ActionResult => {
    const { state: nextState, result } = applyAction(stateRef.current, action);
    if (result.ok) {
      stateRef.current = nextState;
      setState(nextState);
    }
    return result;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('[admin-store] 无法写入本地数据', error);
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const theme = state.settings.theme;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0D1012' : '#F3F1EB');
  }, [state.settings.theme]);

  const value = useMemo<AdminStoreValue>(
    () => ({
      state,
      addMember: (input) => commit({ type: 'ADD_MEMBER', payload: input }),
      updateMember: (id, changes) => commit({ type: 'UPDATE_MEMBER', payload: { id, changes } }),
      updateMemberStatus: (id, status) => commit({ type: 'UPDATE_MEMBER', payload: { id, changes: { status } } }),
      topUp: (memberId, amount, paymentMethod) =>
        commit({ type: 'TOP_UP', payload: { memberId, amount, paymentMethod } }),
      addVehicle: (memberId, vehicle) =>
        commit({ type: 'ADD_VEHICLE', payload: { memberId, vehicle } }),
      createOrder: (input) =>
        commit({ type: 'CREATE_ORDER', payload: { ...input, at: new Date().toISOString() } }),
      toggleChecklist: (orderId, itemId) =>
        commit({ type: 'TOGGLE_CHECKLIST', payload: { orderId, itemId, at: new Date().toISOString() } }),
      setOrderStatus: (orderId, status, note) =>
        commit({ type: 'SET_ORDER_STATUS', payload: { orderId, status, at: new Date().toISOString(), ...(note ? { note } : {}) } }),
      createPackage: (input) =>
        commit({ type: 'CREATE_PACKAGE', payload: { input, at: new Date().toISOString() } }),
      updatePackage: (id, changes) => commit({ type: 'UPDATE_PACKAGE', payload: { id, changes } }),
      setPackageActive: (id, active) => commit({ type: 'SET_PACKAGE_ACTIVE', payload: { id, active } }),
      createAppointment: (input) =>
        commit({ type: 'CREATE_APPOINTMENT', payload: { ...input, at: new Date().toISOString() } }),
      setAppointmentStatus: (id, status) =>
        commit({ type: 'SET_APPOINTMENT_STATUS', payload: { id, status } }),
      setTheme: (theme) => {
        commit({ type: 'SET_THEME', payload: theme });
      },
      setNotification: (key, value) => {
        commit({ type: 'SET_NOTIFICATION', payload: { key, value } });
      },
      updateStore: (changes) => commit({ type: 'UPDATE_STORE', payload: changes }),
      resetData: () => {
        commit({ type: 'RESET_STATE', payload: { now: new Date().toISOString() } });
      },
    }),
    [state, commit],
  );

  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>;
}

export function useAdmin(): AdminStoreValue {
  const context = useContext(AdminStoreContext);
  if (!context) {
    throw new Error('useAdmin 必须在 AdminProvider 内使用');
  }
  return context;
}
