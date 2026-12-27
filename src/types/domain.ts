export type Brand = 'tesla' | 'landrover' | 'bmw' | 'mercedes' | 'volkswagen';

export type MemberTier = 'black' | 'gold' | 'silver' | 'basic';

export type MemberStatus = 'active' | 'dormant';

export type PackageCategory =
  | 'tesla_care'
  | 'tesla_health'
  | 'maintenance'
  | 'detailing'
  | 'membership';

export type OrderStatus = 'pending' | 'in_progress' | 'ready' | 'completed' | 'cancelled';

export type AppointmentStatus = 'booked' | 'arrived' | 'completed' | 'cancelled';

export type PaymentMethod = 'balance' | 'wechat' | 'alipay' | 'card' | 'corporate';

export type ThemeMode = 'light' | 'dark';

export type StaffRole = 'manager' | 'tesla_tech' | 'german_tech' | 'advisor' | 'detailer';

export type AlertLevel = 'danger' | 'warn' | 'info';

export interface Staff {
  id: string;
  name: string;
  role: StaffRole;
  title: string;
  specialty: string[];
  phone: string;
}

export interface TeslaHealth {
  batterySoh: number;
  rangeKm: number;
  softwareVersion: string;
  tirePressure: [number, number, number, number];
  tireTreadMm: number;
  brakeFluidMoisturePct: number;
  cabinFilterDueDays: number;
  desiccantDueDays: number;
  lvBattery: string;
  lvBatteryVoltage: number;
  chargePortTempC: number;
  cellDeltaMv: number;
  insulationMOhm: number;
  heatPump: boolean;
  lastBmsCheck: string;
}

export interface Vehicle {
  id: string;
  memberId: string;
  brand: Brand;
  model: string;
  year: number;
  plate: string;
  vin: string;
  color: string;
  mileage: number;
  nextServiceDate: string;
  nextServiceNote: string;
  tesla?: TeslaHealth;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  tier: MemberTier;
  balance: number;
  points: number;
  joinedAt: string;
  status: MemberStatus;
  tags: string[];
  notes: string;
}

export interface ServicePackage {
  id: string;
  name: string;
  subtitle: string;
  brands: Brand[];
  category: PackageCategory;
  price: number;
  originalPrice: number;
  tag?: string;
  items: string[];
  checklist: string[];
  active: boolean;
  featured?: boolean;
  validDays?: number;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  doneAt?: string;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note: string;
}

export interface Order {
  id: string;
  memberId: string;
  vehicleId: string;
  packageId: string;
  packageName: string;
  packageCategory: PackageCategory;
  listAmount: number;
  originalAmount: number;
  discount: number;
  amount: number;
  status: OrderStatus;
  technicianId: string;
  technicianName: string;
  createdAt: string;
  scheduledAt: string;
  completedAt?: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  pointsEarned: number;
  notes: string;
  checklist: ChecklistItem[];
  events: OrderEvent[];
}

export interface Appointment {
  id: string;
  memberId?: string;
  customerName: string;
  phone: string;
  vehicleId?: string;
  vehicleLabel: string;
  packageId?: string;
  serviceName: string;
  date: string;
  time: string;
  durationMinutes: number;
  technicianName: string;
  status: AppointmentStatus;
  notes: string;
  source: 'app' | 'phone' | 'walkin';
  createdAt: string;
}

export interface NotificationPrefs {
  readyOrder: boolean;
  appointment: boolean;
  maintenance: boolean;
  birthday: boolean;
}

export interface StoreProfile {
  name: string;
  branch: string;
  address: string;
  phone: string;
  hours: string;
  bays: number;
  monthlyTarget: number;
}

export interface AdminSettings {
  theme: ThemeMode;
  notifications: NotificationPrefs;
  store: StoreProfile;
}

export interface NextSeq {
  member: number;
  vehicle: number;
  order: number;
  package: number;
  appointment: number;
}

export interface AdminState {
  version: number;
  members: Member[];
  vehicles: Vehicle[];
  packages: ServicePackage[];
  orders: Order[];
  appointments: Appointment[];
  staff: Staff[];
  settings: AdminSettings;
  nextSeq: NextSeq;
}

/* ------------------------------------------------------------------ */
/* Action inputs                                                       */
/* ------------------------------------------------------------------ */

export interface VehicleInput {
  brand: Brand;
  model: string;
  year: number;
  plate: string;
  vin: string;
  color: string;
  mileage: number;
  nextServiceDate: string;
  nextServiceNote: string;
  tesla?: Partial<TeslaHealth>;
}

export interface AddMemberInput {
  name: string;
  phone: string;
  tier: MemberTier;
  tags: string[];
  notes: string;
  balance?: number;
  vehicle: VehicleInput;
}

export interface UpdateMemberInput {
  name?: string;
  phone?: string;
  tier?: MemberTier;
  tags?: string[];
  notes?: string;
  status?: MemberStatus;
}

export interface CreateOrderInput {
  memberId: string;
  vehicleId: string;
  packageId: string;
  technicianId: string;
  paymentMethod: PaymentMethod;
  discount: number;
  notes: string;
  at: string;
}

export interface PackageInput {
  name: string;
  subtitle: string;
  brands: Brand[];
  category: PackageCategory;
  price: number;
  originalPrice: number;
  tag?: string;
  items: string[];
  checklist?: string[];
  active: boolean;
  validDays?: number;
}

export interface AppointmentInput {
  memberId?: string;
  customerName: string;
  phone: string;
  vehicleId?: string;
  vehicleLabel: string;
  packageId?: string;
  serviceName: string;
  date: string;
  time: string;
  durationMinutes: number;
  technicianName: string;
  notes: string;
  source: 'app' | 'phone' | 'walkin';
  at: string;
}

export type AdminAction =
  | { type: 'ADD_MEMBER'; payload: AddMemberInput }
  | { type: 'UPDATE_MEMBER'; payload: { id: string; changes: UpdateMemberInput } }
  | { type: 'TOP_UP'; payload: { memberId: string; amount: number; paymentMethod: PaymentMethod } }
  | { type: 'ADD_VEHICLE'; payload: { memberId: string; vehicle: VehicleInput } }
  | { type: 'CREATE_ORDER'; payload: CreateOrderInput }
  | { type: 'TOGGLE_CHECKLIST'; payload: { orderId: string; itemId: string; at: string } }
  | {
      type: 'SET_ORDER_STATUS';
      payload: { orderId: string; status: OrderStatus; at: string; note?: string };
    }
  | { type: 'CREATE_PACKAGE'; payload: { input: PackageInput; at: string } }
  | { type: 'UPDATE_PACKAGE'; payload: { id: string; changes: Partial<PackageInput> } }
  | { type: 'SET_PACKAGE_ACTIVE'; payload: { id: string; active: boolean } }
  | { type: 'CREATE_APPOINTMENT'; payload: AppointmentInput }
  | { type: 'SET_APPOINTMENT_STATUS'; payload: { id: string; status: AppointmentStatus } }
  | { type: 'SET_THEME'; payload: ThemeMode }
  | {
      type: 'SET_NOTIFICATION';
      payload: { key: keyof NotificationPrefs; value: boolean };
    }
  | { type: 'UPDATE_STORE'; payload: Partial<StoreProfile> }
  | { type: 'RESET_STATE'; payload: { now: string } };

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
  orderStatus?: OrderStatus;
}
