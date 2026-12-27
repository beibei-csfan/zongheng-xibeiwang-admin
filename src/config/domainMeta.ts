import type {
  AppointmentStatus,
  Brand,
  MemberTier,
  OrderStatus,
  PackageCategory,
  PaymentMethod,
  StaffRole,
} from '../types/domain';

export type Tone = 'neutral' | 'volt' | 'amber' | 'green' | 'red' | 'blue';

export interface BrandMeta {
  label: string;
  en: string;
  color: string;
  tint: string;
  short: string;
}

export const BRAND_ORDER: Brand[] = ['tesla', 'landrover', 'bmw', 'mercedes', 'volkswagen'];

export const BRANDS: Record<Brand, BrandMeta> = {
  tesla: { label: '特斯拉', en: 'TESLA', color: '#D92D2A', tint: '#FBECEB', short: 'T' },
  landrover: { label: '路虎', en: 'RANGE ROVER', color: '#2C6B4F', tint: '#EAF3EE', short: 'LR' },
  bmw: { label: '宝马', en: 'BMW', color: '#2E66C9', tint: '#EAF1FC', short: 'B' },
  mercedes: { label: '奔驰', en: 'MERCEDES-BENZ', color: '#3A4653', tint: '#EEF1F4', short: 'MB' },
  volkswagen: { label: '大众', en: 'VOLKSWAGEN', color: '#1D5BA8', tint: '#E8F0FA', short: 'VW' },
};

export interface TierMeta {
  label: string;
  en: string;
  accent: string;
  soft: string;
  order: number;
}

export const TIER_ORDER: MemberTier[] = ['black', 'gold', 'silver', 'basic'];

export const TIERS: Record<MemberTier, TierMeta> = {
  black: { label: '黑卡会员', en: 'BLACK CARD', accent: '#C9F24B', soft: '#F1F8D8', order: 4 },
  gold: { label: '金卡会员', en: 'GOLD CARD', accent: '#D9A441', soft: '#FBF2DD', order: 3 },
  silver: { label: '银卡会员', en: 'SILVER CARD', accent: '#9AA7B4', soft: '#EEF1F4', order: 2 },
  basic: { label: '星享会员', en: 'STAR MEMBER', accent: '#7F93AA', soft: '#EEF2F6', order: 1 },
};

export interface CategoryMeta {
  label: string;
  en: string;
  shortLabel: string;
  tone: Tone;
}

export const PACKAGE_CATEGORY_ORDER: PackageCategory[] = [
  'tesla_care',
  'tesla_health',
  'maintenance',
  'detailing',
  'membership',
];

export const PACKAGE_CATEGORIES: Record<PackageCategory, CategoryMeta> = {
  tesla_care: { label: '特斯拉养护', en: 'TESLA CARE', shortLabel: '特斯拉养护', tone: 'red' },
  tesla_health: { label: '三电与热管理', en: 'E-TECH', shortLabel: '三电热管理', tone: 'volt' },
  maintenance: { label: '品牌精养', en: 'PRECISION CARE', shortLabel: '品牌精养', tone: 'blue' },
  detailing: { label: '漆面美容', en: 'DETAILING', shortLabel: '漆面美容', tone: 'amber' },
  membership: { label: '会员储值', en: 'MEMBERSHIP', shortLabel: '会员储值', tone: 'neutral' },
};

export interface OrderStatusMeta {
  label: string;
  en: string;
  description: string;
  tone: Tone;
  columnOrder: number;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    label: '待接车',
    en: 'QUEUED',
    description: '已开单，等待车辆到店或工位排期',
    tone: 'amber',
    columnOrder: 0,
  },
  in_progress: {
    label: '施工中',
    en: 'IN BAY',
    description: '技师正在施工，按检查项逐项确认',
    tone: 'volt',
    columnOrder: 1,
  },
  ready: {
    label: '待交付',
    en: 'READY',
    description: '施工与终检完成，等待车主提车',
    tone: 'blue',
    columnOrder: 2,
  },
  completed: {
    label: '已完成',
    en: 'DELIVERED',
    description: '已交付车主，服务记录已归档',
    tone: 'green',
    columnOrder: 3,
  },
  cancelled: {
    label: '已取消',
    en: 'VOID',
    description: '订单已取消，储值支付已原路退回',
    tone: 'neutral',
    columnOrder: 4,
  },
};

export const ORDER_FLOW: OrderStatus[] = ['pending', 'in_progress', 'ready', 'completed'];

export interface AppointmentStatusMeta {
  label: string;
  en: string;
  tone: Tone;
}

export const APPOINTMENT_STATUS_META: Record<AppointmentStatus, AppointmentStatusMeta> = {
  booked: { label: '待到店', en: 'BOOKED', tone: 'amber' },
  arrived: { label: '已到店', en: 'ARRIVED', tone: 'volt' },
  completed: { label: '已接待', en: 'DONE', tone: 'green' },
  cancelled: { label: '已取消', en: 'VOID', tone: 'neutral' },
};

export interface PaymentMeta {
  label: string;
  en: string;
  short: string;
}

export const PAYMENT_METHODS: Record<PaymentMethod, PaymentMeta> = {
  balance: { label: '会员储值', en: 'MEMBER BALANCE', short: '储值' },
  wechat: { label: '微信支付', en: 'WECHAT PAY', short: '微信' },
  alipay: { label: '支付宝', en: 'ALIPAY', short: '支付宝' },
  card: { label: '银行卡', en: 'BANK CARD', short: '银行卡' },
  corporate: { label: '对公转账', en: 'CORPORATE', short: '对公' },
};

export const PAYMENT_ORDER: PaymentMethod[] = ['balance', 'wechat', 'alipay', 'card', 'corporate'];

export const STAFF_ROLE_META: Record<StaffRole, { label: string; en: string }> = {
  manager: { label: '超管 · 店长', en: 'GENERAL MANAGER' },
  tesla_tech: { label: '特斯拉首席技师', en: 'TESLA LEAD TECH' },
  german_tech: { label: '德系 · 路虎技术总监', en: 'EUROPEAN TECH DIRECTOR' },
  advisor: { label: '服务顾问', en: 'SERVICE ADVISOR' },
  detailer: { label: '美容技师', en: 'DETAILING TECH' },
};

export const DEFAULT_CHECKLISTS: Record<PackageCategory, string[]> = {
  tesla_care: [
    '接车环检 · 外观/轮胎/底盘记录',
    '读取车辆数据 · 版本与故障码',
    '按套餐执行专项施工',
    '功能复检与路试',
    '清洁整备 · 交付确认',
  ],
  tesla_health: [
    'BMS 数据流读取',
    '电池 SOH 与单体压差分析',
    '热管理 / 充电系统检测',
    '生成检测报告并解读',
  ],
  maintenance: [
    '接车环检 · 确认保养项目',
    '按品牌标准更换油液/滤芯',
    '电脑读码与全车检测',
    '终检 · 路试与交付',
  ],
  detailing: [
    '漆面检查 · 制定施工方案',
    '深度去污 / 抛光还原',
    '镀晶或车衣施工',
    '终检 · 交车确认',
  ],
  membership: [
    '核对会员资料',
    '激活储值权益与积分',
    '专属服务顾问建档',
    '权益说明与交付',
  ],
};
