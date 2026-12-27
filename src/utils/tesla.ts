import type { AlertLevel, Vehicle } from '../types/domain';

export interface TeslaAlert {
  id: string;
  level: AlertLevel;
  title: string;
  detail: string;
  area: '三电' | '热管理' | '制动' | '轮胎' | '座舱' | '充电';
}

export type TeslaHealthLevel = 'healthy' | 'attention' | 'critical';

export interface TeslaStatus {
  level: TeslaHealthLevel;
  label: string;
  en: string;
  alerts: TeslaAlert[];
}

const TIRE_LABELS = ['左前轮', '右前轮', '左后轮', '右后轮'] as const;
const LEVEL_WEIGHT: Record<AlertLevel, number> = { danger: 0, warn: 1, info: 2 };

/**
 * Derive Tesla-specific health alerts from the vehicle's health snapshot.
 * Thresholds are the shop's inspection reference (纵横养护标准), not a
 * substitute for Tesla's in-vehicle service messages.
 */
export function getTeslaAlerts(vehicle: Vehicle): TeslaAlert[] {
  const t = vehicle.tesla;
  if (!t) return [];
  const alerts: TeslaAlert[] = [];

  const minTire = Math.min(...t.tirePressure);
  const maxTire = Math.max(...t.tirePressure);
  const minIndex = t.tirePressure.indexOf(minTire);
  if (minTire < 2.75) {
    alerts.push({
      id: 'tire-low',
      level: 'danger',
      title: `${TIRE_LABELS[minIndex] ?? '轮胎'}胎压 ${minTire.toFixed(1)} bar`,
      detail: '低于冷胎建议值 2.9 bar（以 B 柱标牌为准），请补气后复查是否慢漏气。',
      area: '轮胎',
    });
  } else if (maxTire - minTire >= 0.2) {
    alerts.push({
      id: 'tire-delta',
      level: 'warn',
      title: `四轮胎压差 ${(maxTire - minTire).toFixed(1)} bar`,
      detail: '建议冷胎统一调整至 B 柱标牌值，避免偏磨与跑偏。',
      area: '轮胎',
    });
  }

  if (t.brakeFluidMoisturePct >= 3.0) {
    alerts.push({
      id: 'brake-fluid-high',
      level: 'danger',
      title: `刹车油含水 ${t.brakeFluidMoisturePct.toFixed(1)}%`,
      detail: '超过 3% 建议更换 DOT4 制动液并排空管路，避免高温制动衰减。',
      area: '制动',
    });
  } else if (t.brakeFluidMoisturePct > 2.0) {
    alerts.push({
      id: 'brake-fluid-watch',
      level: 'warn',
      title: `刹车油含水 ${t.brakeFluidMoisturePct.toFixed(1)}%`,
      detail: '已进入观察区间，建议 3 个月内复测，结合卡钳养护同步评估。',
      area: '制动',
    });
  }

  if (t.cellDeltaMv > 30) {
    alerts.push({
      id: 'cell-delta-high',
      level: 'danger',
      title: `单体压差 ${t.cellDeltaMv} mV`,
      detail: '压差偏高，建议做 BMS 数据流分析、均衡与三电深度体检。',
      area: '三电',
    });
  } else if (t.cellDeltaMv > 20) {
    alerts.push({
      id: 'cell-delta-watch',
      level: 'warn',
      title: `单体压差 ${t.cellDeltaMv} mV`,
      detail: '处于观察区间，建议下次保养时复测并对比历史数据。',
      area: '三电',
    });
  }

  if (t.batterySoh < 90) {
    alerts.push({
      id: 'soh-low',
      level: t.batterySoh < 85 ? 'danger' : 'warn',
      title: `电池健康度 ${t.batterySoh.toFixed(1)}%`,
      detail: '低于 90%，建议每 6 个月复查 SOH、可用容量与快充占比。',
      area: '三电',
    });
  }

  if (t.cabinFilterDueDays <= 0) {
    alerts.push({
      id: 'cabin-filter-overdue',
      level: 'danger',
      title: `座舱滤芯已超期 ${Math.abs(t.cabinFilterDueDays)} 天`,
      detail: '北京沙尘季前建议更换活性炭 / HEPA 滤芯，并同步检查风道。',
      area: '座舱',
    });
  } else if (t.cabinFilterDueDays <= 30) {
    alerts.push({
      id: 'cabin-filter-soon',
      level: 'warn',
      title: `座舱滤芯 ${t.cabinFilterDueDays} 天后到期`,
      detail: '建议预约空调净舱套餐，滤芯与干燥剂一并检查。',
      area: '座舱',
    });
  }

  if (t.desiccantDueDays <= 0) {
    alerts.push({
      id: 'desiccant-overdue',
      level: 'danger',
      title: `AC 干燥剂已超期 ${Math.abs(t.desiccantDueDays)} 天`,
      detail: '干燥剂饱和会加重蒸发箱异味与结露，建议更换并做风道杀菌。',
      area: '座舱',
    });
  } else if (t.desiccantDueDays <= 45) {
    alerts.push({
      id: 'desiccant-soon',
      level: 'warn',
      title: `AC 干燥剂剩余 ${t.desiccantDueDays} 天`,
      detail: '建议下次座舱养护时一并更换，避免吸湿饱和后产生异味。',
      area: '座舱',
    });
  }

  if (t.lvBattery.includes('建议检测') || (t.lvBattery.includes('12V') && t.lvBatteryVoltage < 12.3)) {
    alerts.push({
      id: 'lv-battery',
      level: 'warn',
      title: `低压电池 ${t.lvBatteryVoltage.toFixed(1)}V`,
      detail: '冷态电压偏低 / 已到观察期，建议做负载检测，必要时更换低压电池。',
      area: '充电',
    });
  }

  if (t.chargePortTempC > 30) {
    alerts.push({
      id: 'charge-port-temp',
      level: 'warn',
      title: `充电口温升 ${t.chargePortTempC.toFixed(1)}℃`,
      detail: '直流快充后温升偏高，建议检查充电口触点、枪线与散热。',
      area: '充电',
    });
  }

  return alerts.sort((a, b) => LEVEL_WEIGHT[a.level] - LEVEL_WEIGHT[b.level]);
}

export function getTeslaStatus(vehicle: Vehicle): TeslaStatus {
  const alerts = getTeslaAlerts(vehicle);
  if (alerts.some((alert) => alert.level === 'danger')) {
    return { level: 'critical', label: '需优先处理', en: 'ATTENTION', alerts };
  }
  if (alerts.some((alert) => alert.level === 'warn')) {
    return { level: 'attention', label: '建议关注', en: 'MONITOR', alerts };
  }
  return { level: 'healthy', label: '状态良好', en: 'HEALTHY', alerts };
}

export interface TeslaFleetStats {
  total: number;
  averageSoh: number;
  attentionCount: number;
  criticalCount: number;
  alertCount: number;
  totalMileage: number;
}

export function getTeslaFleetStats(vehicles: Vehicle[]): TeslaFleetStats {
  const teslas = vehicles.filter((vehicle): vehicle is Vehicle & { tesla: NonNullable<Vehicle['tesla']> } => Boolean(vehicle.tesla));
  if (teslas.length === 0) {
    return { total: 0, averageSoh: 0, attentionCount: 0, criticalCount: 0, alertCount: 0, totalMileage: 0 };
  }
  let sohSum = 0;
  let attentionCount = 0;
  let criticalCount = 0;
  let alertCount = 0;
  let totalMileage = 0;
  for (const vehicle of teslas) {
    sohSum += vehicle.tesla.batterySoh;
    totalMileage += vehicle.mileage;
    const status = getTeslaStatus(vehicle);
    if (status.level === 'attention') attentionCount += 1;
    if (status.level === 'critical') criticalCount += 1;
    alertCount += status.alerts.length;
  }
  return {
    total: teslas.length,
    averageSoh: sohSum / teslas.length,
    attentionCount: attentionCount + criticalCount,
    criticalCount,
    alertCount,
    totalMileage,
  };
}

export interface TeslaDiagnosticDimension {
  id: string;
  index: string;
  code: string;
  title: string;
  subtitle: string;
  items: string[];
  note: string;
}

export const TESLA_DIAGNOSTICS: TeslaDiagnosticDimension[] = [
  {
    id: 'bms',
    index: '01',
    code: 'BMS',
    title: '三电系统',
    subtitle: 'HIGH-VOLTAGE & BMS',
    items: ['电池 SOH 与可用容量', '单体电压压差与均衡', '高压绝缘阻值', 'BMS 故障码与历史数据'],
    note: '不只看表显续航，更看电池包的真实一致性与可用容量。',
  },
  {
    id: 'thermal',
    index: '02',
    code: 'THERMAL',
    title: '热管理',
    subtitle: 'HEAT PUMP / OCTOVALVE',
    items: ['热泵与八通阀动作', '冷却液冰点与电导率', '水泵 / 电子风扇负载', 'PTC 与压缩机数据流'],
    note: '北京冬季低温，热管理效率直接决定续航与充电速度。',
  },
  {
    id: 'brake',
    index: '03',
    code: 'BRAKE',
    title: '制动系统',
    subtitle: 'BRAKE & CALIPER',
    items: ['卡钳拆解清洁与导向销润滑', '刹车片 / 刹车盘厚度', 'DOT4 刹车油含水率', '制动力与路试复核'],
    note: '能量回收让机械刹车用得少，融雪剂路面下卡钳更易卡滞。',
  },
  {
    id: 'tire',
    index: '04',
    code: 'CHASSIS',
    title: '轮胎底盘',
    subtitle: 'TIRE & ALIGNMENT',
    items: ['冷胎胎压与花纹深度', '偏磨 / 吃胎检查', '四轮定位与动平衡', '摆臂 / 球头 / 连杆间隙'],
    note: '电机瞬时扭矩大，后轮偏磨与定位偏差更要按里程复查。',
  },
  {
    id: 'cabin',
    index: '05',
    code: 'CABIN',
    title: '座舱空气',
    subtitle: 'CABIN & DESICCANT',
    items: ['活性炭 / HEPA 滤芯', 'AC 干燥剂状态', '蒸发箱可视杀菌', '出风温度与风量'],
    note: '沙尘与柳絮季前处理滤芯和干燥剂，从源头解决空调异味。',
  },
  {
    id: 'charge',
    index: '06',
    code: 'CHARGE',
    title: '充电系统',
    subtitle: 'CHARGE PORT & LV',
    items: ['直流充电口温升', '充电枪 / 家充桩检测', '16V 锂电或 12V 铅酸健康', '低压系统休眠电流'],
    note: '充电口温升与低压电池，是纯电车型抛锚的高频诱因。',
  },
];

export interface TeslaKnowledgeNote {
  code: string;
  tag: string;
  title: string;
  body: string;
}

export const TESLA_KNOWLEDGE: TeslaKnowledgeNote[] = [
  {
    code: 'NOTE 01',
    tag: '制动',
    title: '能量回收不等于不用刹车',
    body: '北京冬季融雪剂加上机械刹车使用频率低，卡钳导向销容易锈蚀卡滞。建议每 12 个月或 20,000 km 拆检清洁并润滑，同时复测刹车油含水率。',
  },
  {
    code: 'NOTE 02',
    tag: '座舱',
    title: '沙尘季前换的不只是滤芯',
    body: 'Model 3 / Model Y 的空调异味常来自蒸发箱与吸湿饱和的干燥剂。先做干燥剂更换与蒸发箱清洁，再换活性炭或 HEPA 滤芯，而不是用香氛盖味。',
  },
  {
    code: 'NOTE 03',
    tag: '轮胎',
    title: '胎压按 B 柱标牌，不凭手感',
    body: 'Model Y 19 英寸原厂标牌为 2.9 bar（冷胎）。纯电车型自重更大，胎压偏低会同时增加滚阻、吃胎与高速行驶风险；每 1 万公里建议做一次轮胎换位。',
  },
  {
    code: 'NOTE 04',
    tag: '三电',
    title: '电池健康要读数据，不猜续航',
    body: 'SOH、单体压差、绝缘阻值与充电口温升要结合看。表显续航会随驾驶习惯与气温波动，BMS 数据流才能判断电池包的真实状态。',
  },
];
