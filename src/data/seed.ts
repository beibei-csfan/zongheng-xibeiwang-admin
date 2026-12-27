import { DEFAULT_CHECKLISTS } from '../config/domainMeta';
import type {
  AdminState,
  Appointment,
  Brand,
  ChecklistItem,
  Member,
  Order,
  OrderEvent,
  OrderStatus,
  PaymentMethod,
  ServicePackage,
  Staff,
  TeslaHealth,
  Vehicle,
} from '../types/domain';
import { addMinutes, dayKeyOffset, isoAt, isoFromDayTime } from '../utils/date';

const ALL_BRANDS: Brand[] = ['tesla', 'landrover', 'bmw', 'mercedes', 'volkswagen'];

export const SEED_STAFF: Staff[] = [
  {
    id: 's-001',
    name: '何金良',
    role: 'manager',
    title: '超管 · 店长',
    specialty: ['门店运营', '会员体系', '服务质控'],
    phone: '内线 8001',
  },
  {
    id: 's-002',
    name: '李维',
    role: 'tesla_tech',
    title: '特斯拉首席技师',
    specialty: ['BMS / 三电', '热管理', '制动养护'],
    phone: '内线 8002',
  },
  {
    id: 's-003',
    name: '张磊',
    role: 'german_tech',
    title: '德系 · 路虎技术总监',
    specialty: ['宝马 / 奔驰 / 大众', '路虎全地形', '空气悬挂'],
    phone: '内线 8003',
  },
  {
    id: 's-004',
    name: '王琳',
    role: 'advisor',
    title: '服务顾问',
    specialty: ['会员接待', '套餐规划', '交车回访'],
    phone: '内线 8004',
  },
  {
    id: 's-005',
    name: '周航',
    role: 'detailer',
    title: '美容技师',
    specialty: ['漆面精护', '隐形车衣', '内饰深清'],
    phone: '内线 8005',
  },
];

const TESLA_CHECKLIST_CARE = [
  '接车环检 · 外观 / 轮胎 / 底盘记录',
  'BMS 数据流 · SOH / 单体压差 / 绝缘',
  '热管理专项 · 热泵 / 八通阀 / 冷却液',
  '空调净舱 · 滤芯 / 干燥剂 / 风道杀菌',
  '制动养护 · 卡钳清洁润滑 / 刹车油检测',
  '轮胎底盘 · 换位 / 动平衡 / 胎压',
  '软件与钥匙 · 版本核对 / 手机钥匙',
  '终检交付 · 路试 / 清洁 / 数据报告',
];

function buildPackages(now: Date): ServicePackage[] {
  const base = (offset: number) => isoAt(now, -offset, 10, 0);
  return [
    {
      id: 'pkg-tsl-care',
      name: '特斯拉 · 精工无忧年卡',
      subtitle: '12 个月全周期养护 · 三电 / 热管理 / 制动 / 座舱',
      brands: ['tesla'],
      category: 'tesla_care',
      price: 3680,
      originalPrice: 4980,
      tag: '王牌年卡',
      featured: true,
      validDays: 365,
      items: [
        '三电年度体检：BMS 数据流、SOH、单体压差、绝缘阻值',
        '热管理专项：热泵 / 八通阀动作、冷却液冰点与电导率',
        '空调净舱：活性炭 / HEPA 滤芯 + AC 干燥剂 + 风道杀菌',
        '制动养护：卡钳清洁润滑 + 刹车油含水检测',
        '轮胎底盘：换位 / 动平衡 / 四轮定位 + 花纹偏磨检查',
        '软件与钥匙：车机版本核对、手机钥匙 / 卡片配对',
        '全年 12 次精洗 + 24 小时道路救援',
      ],
      checklist: TESLA_CHECKLIST_CARE,
      active: true,
      createdAt: base(210),
    },
    {
      id: 'pkg-tsl-bms',
      name: '特斯拉 · 三电深度体检',
      subtitle: 'BMS 数据流 + 电池一致性 + 充电系统',
      brands: ['tesla'],
      category: 'tesla_health',
      price: 680,
      originalPrice: 1080,
      tag: 'BMS 报告',
      validDays: 30,
      items: [
        'BMS 数据流读取与历史故障码核对',
        '电池 SOH、可用容量与单体电压压差',
        '高压绝缘阻值与充电口温升检测',
        '热泵 / 八通阀效率与冷却液状态',
        '16V 锂电或 12V 铅酸低压电池健康',
        '出具中文三电体检报告与养护建议',
      ],
      checklist: [
        '接车 · 核对 VIN 与车机版本',
        'BMS 数据流读取 · SOH / 单体压差',
        '高压绝缘与充电口温升检测',
        '热管理数据流 · 热泵 / 八通阀',
        '低压电池与休眠电流检测',
        '生成三电体检报告并向车主解读',
      ],
      active: true,
      createdAt: base(195),
    },
    {
      id: 'pkg-tsl-cabin',
      name: '特斯拉 · 空调净舱套餐',
      subtitle: '滤芯 + 干燥剂 + 蒸发箱，从源头去味',
      brands: ['tesla'],
      category: 'tesla_care',
      price: 468,
      originalPrice: 780,
      tag: '沙尘季必备',
      validDays: 30,
      items: [
        '活性炭 / HEPA 滤芯更换（按车型配置）',
        'AC 干燥剂更换，恢复吸湿能力',
        '蒸发箱可视清洁与风道杀菌',
        '出风温度与风量检测',
        '座舱异味源排查建议',
      ],
      checklist: [
        '拆检旧滤芯 · 记录脏污与风道情况',
        '更换活性炭 / HEPA 滤芯',
        '更换 AC 干燥剂',
        '蒸发箱可视清洁 · 风道杀菌',
        '出风温度 / 风量检测并路试',
      ],
      active: true,
      createdAt: base(180),
    },
    {
      id: 'pkg-tsl-brake',
      name: '特斯拉 · 制动焕新养护',
      subtitle: '卡钳拆解清洁润滑 + DOT4 刹车油检测',
      brands: ['tesla'],
      category: 'tesla_care',
      price: 880,
      originalPrice: 1380,
      tag: '冬季必做',
      validDays: 30,
      items: [
        '四轮卡钳拆解清洁与导向销润滑',
        '刹车片 / 刹车盘厚度测量',
        'DOT4 刹车油含水率检测（超 3% 建议更换）',
        '制动软管与驻车机构检查',
        '路试与制动力复核',
      ],
      checklist: [
        '接车 · 制动系统外观与故障码检查',
        '四轮卡钳拆解清洁 · 导向销润滑',
        '刹车片 / 盘厚度测量记录',
        '刹车油含水率检测 · 超 3% 更换',
        '路试与制动力复核',
      ],
      active: true,
      createdAt: base(165),
    },
    {
      id: 'pkg-tsl-tire',
      name: '特斯拉 · 轮胎底盘精准养护',
      subtitle: '四轮定位 + 换位动平衡 + 底盘间隙检查',
      brands: ['tesla'],
      category: 'tesla_care',
      price: 1280,
      originalPrice: 1780,
      tag: '每 1 万公里',
      validDays: 30,
      items: [
        '轮胎花纹深度与偏磨 / 吃胎记录',
        '四轮换位 + 动平衡',
        '3D 四轮定位与数据校正',
        '摆臂 / 球头 / 连杆间隙检查',
        '冷胎胎压按 B 柱标牌标定',
      ],
      checklist: [
        '花纹深度 / 偏磨记录 · 冷胎胎压',
        '四轮换位',
        '四轮动平衡',
        '3D 四轮定位 · 数据校正',
        '底盘摆臂 / 球头间隙检查 · 路试',
      ],
      active: true,
      createdAt: base(150),
    },
    {
      id: 'pkg-tsl-thermal',
      name: '特斯拉 · 热管理专项检测',
      subtitle: '热泵 / 八通阀 / 冷却液 / 水泵数据流',
      brands: ['tesla'],
      category: 'tesla_health',
      price: 580,
      originalPrice: 980,
      tag: '热泵 / 八通阀',
      validDays: 30,
      items: [
        '热泵系统数据流与压力分析',
        '八通阀动作测试与模式切换',
        '冷却液冰点、电导率与液位',
        '水泵 / 电子风扇 / 压缩机负载',
        'PTC 暖风与除霜效率（无热泵车型）',
      ],
      checklist: [
        '接车 · 热管理故障码扫描',
        '热泵数据流 · 压缩机 / 压力',
        '八通阀动作测试',
        '冷却液冰点 / 电导率 · 水泵与风扇',
        '暖风 / 除霜路试与报告',
      ],
      active: true,
      createdAt: base(135),
    },
    {
      id: 'pkg-tsl-inspect',
      name: '特斯拉 · 电池尽调验车',
      subtitle: '二手 / 整备前必做，出具电池与结构报告',
      brands: ['tesla'],
      category: 'tesla_health',
      price: 980,
      originalPrice: 1580,
      tag: '尽调报告',
      validDays: 30,
      items: [
        'VIN 与配置核对，读取 BMS 历史数据',
        '电池 SOH、单体压差、快充占比与温度记录',
        '热管理、制动、轮胎底盘全项检查',
        '结构件、漆面与玻璃日期检测',
        '充电口与低压电池健康评估',
        '出具中文尽调报告，标注整备预算',
      ],
      checklist: [
        'VIN / 配置核对 · 车机与故障码',
        'BMS 历史数据 · SOH / 单体压差',
        '热管理 / 充电口 / 低压电池',
        '结构件 / 漆面 / 玻璃日期',
        '制动 / 轮胎底盘 / 路试',
        '生成尽调报告 · 标注整备建议',
      ],
      active: true,
      createdAt: base(120),
    },
    {
      id: 'pkg-lr-terrain',
      name: '路虎 · 全地形尊享养护',
      subtitle: '全合成机油机滤 + 空气悬挂 + 全地形标定',
      brands: ['landrover'],
      category: 'maintenance',
      price: 2680,
      originalPrice: 3580,
      tag: '空气悬挂检查',
      validDays: 180,
      items: [
        '全合成机油 + 原厂标准机滤更换',
        '空气滤芯 / 空调滤芯更换',
        '空气悬挂高度、气密与压缩机检查',
        '全地形反馈系统标定与故障码核对',
        '差速器 / 分动箱油液检查',
        '四轮制动与底盘胶套检查',
      ],
      checklist: [
        '接车环检 · 电脑读码',
        '全合成机油机滤 · 空滤 / 空调滤',
        '空气悬挂高度 / 气密 / 压缩机',
        '全地形反馈系统标定',
        '差速器 / 分动箱油液 · 制动底盘',
        '终检路试 · 交付',
      ],
      active: true,
      createdAt: base(105),
    },
    {
      id: 'pkg-de-care',
      name: '德系 · 精养焕新套餐',
      subtitle: '宝马 / 奔驰 / 大众适用，原厂标准油液与全车检测',
      brands: ['bmw', 'mercedes', 'volkswagen'],
      category: 'maintenance',
      price: 1580,
      originalPrice: 2280,
      tag: '原厂标准',
      validDays: 180,
      items: [
        '全合成机油 + 原厂标准机滤更换',
        '空气滤芯 / 空调滤芯清洁或更换',
        '全车电脑读码与故障码解释',
        '制动片 / 刹车盘 / 刹车油检测',
        '轮胎花纹、胎压与底盘悬挂检查',
        '电瓶健康检测 + 全车精洗',
      ],
      checklist: [
        '接车环检 · 电脑全车读码',
        '全合成机油 + 机滤更换',
        '空气滤 / 空调滤清洁或更换',
        '制动系统 · 轮胎底盘 · 电瓶检测',
        '终检路试 · 机舱清洁 · 交车',
      ],
      active: true,
      createdAt: base(90),
    },
    {
      id: 'pkg-detailing',
      name: '高定 · 漆面精护套餐',
      subtitle: '深度去污 + 抛光还原 + 镀晶养护',
      brands: ALL_BRANDS,
      category: 'detailing',
      price: 2280,
      originalPrice: 3280,
      tag: '漆面还原',
      validDays: 30,
      items: [
        '漆面深度去污、铁粉 / 沥青去除',
        '漆面厚度测量与抛光还原',
        '9H 镀晶施工，提升疏水与耐污',
        '内饰深度清洁与皮革养护',
        '玻璃去油膜 + 轮胎养护',
      ],
      checklist: [
        '漆面检查 · 厚度测量与施工方案',
        '深度去污 · 铁粉 / 沥青去除',
        '抛光还原 · 漆面镜面处理',
        '9H 镀晶施工与固化',
        '内饰深清 · 玻璃去油膜 · 终检',
      ],
      active: true,
      createdAt: base(75),
    },
    {
      id: 'pkg-black',
      name: '纵横黑卡 · 尊享储值',
      subtitle: '储值到账 ¥12,000 + 全年精洗 + 专属顾问',
      brands: ALL_BRANDS,
      category: 'membership',
      price: 9800,
      originalPrice: 12000,
      tag: '黑卡权益',
      validDays: 365,
      items: [
        '储值到账 ¥12,000，全品牌门店通用',
        '全年 12 次高定精洗',
        '全年 4 次免费取送车（门店 15 km 内）',
        '专属服务顾问 1 对 1 建档',
        '工时费 8 折，套餐优先预约',
        '生日月专属座舱养护礼遇',
      ],
      checklist: [
        '核对会员资料 · 签署储值协议',
        '激活 ¥12,000 储值权益与积分',
        '专属服务顾问建档',
        '权益说明 · 交付实体 / 电子黑卡',
        '首月回访计划登记',
      ],
      active: true,
      createdAt: base(60),
    },
  ];
}

function buildMembers(now: Date): Member[] {
  const joined = (daysAgo: number) => isoAt(now, -daysAgo, 11, 0);
  return [
    {
      id: 'm-001',
      name: '陈屿',
      phone: '13811729046',
      tier: 'black',
      balance: 6420,
      points: 3280,
      joinedAt: joined(620),
      status: 'active',
      tags: ['技术型车主', '高复购', '转介绍'],
      notes: '关注 BMS 数据与热管理，偏好原厂标准工艺；沟通时直接给数据。',
    },
    {
      id: 'm-002',
      name: '林知夏',
      phone: '13910883261',
      tier: 'gold',
      balance: 2180,
      points: 1460,
      joinedAt: joined(410),
      status: 'active',
      tags: ['通勤高频', '沙尘季养护'],
      notes: '车辆多停地面，春季柳絮 / 沙尘后空调异味明显。',
    },
    {
      id: 'm-003',
      name: '周牧野',
      phone: '18601275520',
      tier: 'black',
      balance: 9800,
      points: 5620,
      joinedAt: joined(880),
      status: 'active',
      tags: ['老客户', '性能控'],
      notes: 'Model S 车主，接受深度整备方案，常跑高速。',
    },
    {
      id: 'm-004',
      name: '沈清和',
      phone: '13581916402',
      tier: 'gold',
      balance: 3200,
      points: 880,
      joinedAt: joined(120),
      status: 'active',
      tags: ['新晋特斯拉车主', '首年体检'],
      notes: '2024 款 Model Y，首次首年三电体检，偏好周末上午到店。',
    },
    {
      id: 'm-005',
      name: '江砚',
      phone: '13701369885',
      tier: 'basic',
      balance: 300,
      points: 420,
      joinedAt: joined(1500),
      status: 'active',
      tags: ['老车整备', '电池关注'],
      notes: '2019 款 Model 3，长期快充为主，重点跟踪单体压差与 12V 低压电池。',
    },
    {
      id: 'm-006',
      name: '赵启明',
      phone: '13911645372',
      tier: 'gold',
      balance: 1560,
      points: 2100,
      joinedAt: joined(760),
      status: 'active',
      tags: ['路虎车主', '周末自驾'],
      notes: '经常跑京郊非铺装路，关注空气悬挂与全地形模式。',
    },
    {
      id: 'm-007',
      name: '许亦舟',
      phone: '13691027461',
      tier: 'silver',
      balance: 880,
      points: 690,
      joinedAt: joined(300),
      status: 'active',
      tags: ['德系精养'],
      notes: '宝马 530Li，通勤为主，习惯工作日上午到店。',
    },
    {
      id: 'm-008',
      name: '罗一舟',
      phone: '13810296673',
      tier: 'gold',
      balance: 4600,
      points: 1880,
      joinedAt: joined(520),
      status: 'active',
      tags: ['漆面要求高', '公司车队'],
      notes: 'X5 与公司车辆都在本店养护，交车标准要求高。',
    },
    {
      id: 'm-009',
      name: '顾南乔',
      phone: '18511623094',
      tier: 'black',
      balance: 7600,
      points: 4320,
      joinedAt: joined(900),
      status: 'active',
      tags: ['黑卡会员', '注重体验'],
      notes: 'GLC 300 L，接送孩子为主，偏好上午到店、当天交车。',
    },
    {
      id: 'm-010',
      name: '苏漫',
      phone: '13717680952',
      tier: 'gold',
      balance: 2400,
      points: 1280,
      joinedAt: joined(340),
      status: 'active',
      tags: ['家庭用车'],
      notes: '途昂 7 座，节假日长途前习惯做全车检查。',
    },
    {
      id: 'm-011',
      name: '唐可',
      phone: '18811266740',
      tier: 'basic',
      balance: 300,
      points: 60,
      joinedAt: joined(0),
      status: 'active',
      tags: ['新会员', '纯电车主'],
      notes: 'ID.4 CROZZ，今日新建档，关注首保与空调滤芯。',
    },
  ];
}

function tesla(now: Date, input: TeslaHealth, lastBmsDaysAgo: number): TeslaHealth {
  return { ...input, lastBmsCheck: dayKeyOffset(now, -lastBmsDaysAgo) };
}

function buildVehicles(now: Date): Vehicle[] {
  const next = (days: number) => dayKeyOffset(now, days);
  return [
    {
      id: 'v-001',
      memberId: 'm-001',
      brand: 'tesla',
      model: 'Model Y 长续航全轮驱动版',
      year: 2023,
      plate: '京AD·58217',
      vin: 'LRWYHCFS8PC184206',
      color: '珍珠白',
      mileage: 38620,
      nextServiceDate: next(12),
      nextServiceNote: '座舱滤芯 + 空调干燥剂',
      tesla: tesla(
        now,
        {
          batterySoh: 96.4,
          rangeKm: 498,
          softwareVersion: '2026.44.25',
          tirePressure: [2.9, 2.9, 2.9, 2.8],
          tireTreadMm: 6.2,
          brakeFluidMoisturePct: 1.2,
          cabinFilterDueDays: 12,
          desiccantDueDays: 45,
          lvBattery: '16V 锂电 · 健康',
          lvBatteryVoltage: 15.4,
          chargePortTempC: 21.4,
          cellDeltaMv: 18,
          insulationMOhm: 28.6,
          heatPump: true,
          lastBmsCheck: '',
        },
        8,
      ),
    },
    {
      id: 'v-002',
      memberId: 'm-002',
      brand: 'tesla',
      model: 'Model 3 后轮驱动版',
      year: 2022,
      plate: '京AD·30691',
      vin: 'LRW3E7FA6NC095217',
      color: '深海蓝',
      mileage: 52300,
      nextServiceDate: next(6),
      nextServiceNote: '空调滤芯 + 干燥剂',
      tesla: tesla(
        now,
        {
          batterySoh: 94.1,
          rangeKm: 402,
          softwareVersion: '2026.44.25',
          tirePressure: [2.9, 2.9, 2.8, 2.9],
          tireTreadMm: 4.8,
          brakeFluidMoisturePct: 2.1,
          cabinFilterDueDays: 6,
          desiccantDueDays: 62,
          lvBattery: '16V 锂电 · 健康',
          lvBatteryVoltage: 15.3,
          chargePortTempC: 23.8,
          cellDeltaMv: 24,
          insulationMOhm: 22.1,
          heatPump: true,
          lastBmsCheck: '',
        },
        15,
      ),
    },
    {
      id: 'v-003',
      memberId: 'm-003',
      brand: 'tesla',
      model: 'Model S 双电机全轮驱动版',
      year: 2022,
      plate: '京AD·77105',
      vin: '5YJSA7E21NF472803',
      color: '曜石黑',
      mileage: 61400,
      nextServiceDate: next(3),
      nextServiceNote: '制动焕新 + 热管理复检',
      tesla: tesla(
        now,
        {
          batterySoh: 92.8,
          rangeKm: 588,
          softwareVersion: '2026.38.6',
          tirePressure: [2.9, 2.9, 2.9, 2.9],
          tireTreadMm: 5.6,
          brakeFluidMoisturePct: 3.2,
          cabinFilterDueDays: -5,
          desiccantDueDays: 20,
          lvBattery: '16V 锂电 · 健康',
          lvBatteryVoltage: 15.1,
          chargePortTempC: 25.6,
          cellDeltaMv: 27,
          insulationMOhm: 19.8,
          heatPump: true,
          lastBmsCheck: '',
        },
        20,
      ),
    },
    {
      id: 'v-004',
      memberId: 'm-004',
      brand: 'tesla',
      model: 'Model Y 后轮驱动版',
      year: 2024,
      plate: '京AD·90318',
      vin: 'LRWYHCFS1RC316740',
      color: '星空灰',
      mileage: 9840,
      nextServiceDate: next(28),
      nextServiceNote: '首年三电体检',
      tesla: tesla(
        now,
        {
          batterySoh: 99.1,
          rangeKm: 435,
          softwareVersion: '2026.44.25',
          tirePressure: [2.9, 2.9, 2.9, 2.9],
          tireTreadMm: 7.4,
          brakeFluidMoisturePct: 0.8,
          cabinFilterDueDays: 140,
          desiccantDueDays: 320,
          lvBattery: '16V 锂电 · 健康',
          lvBatteryVoltage: 15.5,
          chargePortTempC: 20.1,
          cellDeltaMv: 9,
          insulationMOhm: 42.5,
          heatPump: true,
          lastBmsCheck: '',
        },
        3,
      ),
    },
    {
      id: 'v-005',
      memberId: 'm-005',
      brand: 'tesla',
      model: 'Model 3 长续航全轮驱动版',
      year: 2019,
      plate: '京AD·11209',
      vin: '5YJ3E1EB9KF192638',
      color: '冷光银',
      mileage: 96400,
      nextServiceDate: next(1),
      nextServiceNote: '三电深度体检（单体压差预警）',
      tesla: tesla(
        now,
        {
          batterySoh: 88.6,
          rangeKm: 368,
          softwareVersion: '2026.32.8',
          tirePressure: [2.7, 2.8, 2.8, 2.9],
          tireTreadMm: 3.4,
          brakeFluidMoisturePct: 2.8,
          cabinFilterDueDays: 2,
          desiccantDueDays: -10,
          lvBattery: '12V 铅酸 · 建议检测',
          lvBatteryVoltage: 11.9,
          chargePortTempC: 31.2,
          cellDeltaMv: 38,
          insulationMOhm: 14.7,
          heatPump: false,
          lastBmsCheck: '',
        },
        35,
      ),
    },
    {
      id: 'v-006',
      memberId: 'm-006',
      brand: 'landrover',
      model: 'Range Rover Velar 3.0T P340',
      year: 2022,
      plate: '京A·8K3D2',
      vin: 'SALYA2AN6NA348125',
      color: '圣托里尼黑',
      mileage: 64200,
      nextServiceDate: next(18),
      nextServiceNote: '全地形养护复检',
    },
    {
      id: 'v-007',
      memberId: 'm-007',
      brand: 'bmw',
      model: '530Li 2.0T 尊享型',
      year: 2023,
      plate: '京N·7M2Q8',
      vin: 'LBV5S3104PSN21608',
      color: '碳黑',
      mileage: 41200,
      nextServiceDate: next(10),
      nextServiceNote: '基础保养 + 制动液检测',
    },
    {
      id: 'v-008',
      memberId: 'm-008',
      brand: 'bmw',
      model: 'X5 xDrive40Li 3.0T',
      year: 2023,
      plate: '京A·6V2N9',
      vin: 'LBV41EP08PSN10527',
      color: '矿石白',
      mileage: 33800,
      nextServiceDate: next(25),
      nextServiceNote: '机油机滤 + 空调滤芯',
    },
    {
      id: 'v-009',
      memberId: 'm-009',
      brand: 'mercedes',
      model: 'GLC 300 L 4MATIC',
      year: 2022,
      plate: '京A·5T9H6',
      vin: 'LE4ZG4HB6NL762341',
      color: '北极白',
      mileage: 47800,
      nextServiceDate: next(15),
      nextServiceNote: '基础保养 B + 制动检测',
    },
    {
      id: 'v-010',
      memberId: 'm-010',
      brand: 'volkswagen',
      model: '途昂 380TSI 四驱尊崇豪华版',
      year: 2022,
      plate: '京A·3R8P1',
      vin: 'LSVUC6CA8NN204719',
      color: '玄武黑',
      mileage: 58600,
      nextServiceDate: next(20),
      nextServiceNote: '机油机滤 + 四驱检查',
    },
    {
      id: 'v-011',
      memberId: 'm-011',
      brand: 'volkswagen',
      model: 'ID.4 CROZZ 长续航 PRO 版',
      year: 2023,
      plate: '京AD·60277',
      vin: 'LSVAD6B21P2091836',
      color: '离子灰',
      mileage: 21300,
      nextServiceDate: next(40),
      nextServiceNote: '纯电常规检查 + 空调滤芯',
    },
  ];
}

function defaultChecklist(pkg: ServicePackage): string[] {
  if (pkg.checklist.length > 0) return pkg.checklist;
  return DEFAULT_CHECKLISTS[pkg.category];
}

function buildChecklist(
  labels: string[],
  orderId: string,
  doneCount: number,
  createdAt: string,
): ChecklistItem[] {
  return labels.map((label, index) => {
    const done = index < doneCount;
    return {
      id: `${orderId}-c${index + 1}`,
      label,
      done,
      ...(done ? { doneAt: addMinutes(createdAt, 18 + index * 7) } : {}),
    };
  });
}

function buildEvents(status: OrderStatus, createdAt: string, paymentNote: string): OrderEvent[] {
  const events: OrderEvent[] = [{ status: 'pending', at: createdAt, note: `开单 · 已收款（${paymentNote}）` }];
  if (status === 'cancelled') {
    events.push({ status: 'cancelled', at: addMinutes(createdAt, 24), note: '订单取消，储值原路退回' });
    return events;
  }
  if (status === 'pending') return events;
  events.push({ status: 'in_progress', at: addMinutes(createdAt, 16), note: '车辆已接车，开始施工' });
  if (status === 'in_progress') return events;
  events.push({ status: 'ready', at: addMinutes(createdAt, 98), note: '施工项全部完成，终检通过，待交付' });
  if (status === 'ready') return events;
  events.push({ status: 'completed', at: addMinutes(createdAt, 156), note: '已交付车主，服务归档' });
  return events;
}

interface OrderSeedSpec {
  at: string;
  memberId: string;
  vehicleId: string;
  packageId: string;
  technicianId: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  doneCount?: number;
  discount?: number;
  notes?: string;
}

function buildOrders(
  now: Date,
  packages: ServicePackage[],
  members: Member[],
  vehicles: Vehicle[],
  staff: Staff[],
): { orders: Order[]; nextSeq: number } {
  const pkgById = new Map(packages.map((pkg) => [pkg.id, pkg]));
  const memberById = new Map(members.map((member) => [member.id, member]));
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const staffById = new Map(staff.map((member) => [member.id, member]));

  const requirePkg = (id: string): ServicePackage => {
    const pkg = pkgById.get(id);
    if (!pkg) throw new Error(`未找到套餐 ${id}`);
    return pkg;
  };
  const requireMember = (id: string): Member => {
    const member = memberById.get(id);
    if (!member) throw new Error(`未找到会员 ${id}`);
    return member;
  };
  const requireVehicle = (id: string): Vehicle => {
    const vehicle = vehicleById.get(id);
    if (!vehicle) throw new Error(`未找到车辆 ${id}`);
    return vehicle;
  };
  const requireStaff = (id: string): Staff => {
    const member = staffById.get(id);
    if (!member) throw new Error(`未找到员工 ${id}`);
    return member;
  };

  let seq = 1;
  const orders: Order[] = [];

  const addOrder = (spec: OrderSeedSpec): Order => {
    const id = `WO-${String(seq).padStart(4, '0')}`;
    seq += 1;
    const pkg = requirePkg(spec.packageId);
    const member = requireMember(spec.memberId);
    const vehicle = requireVehicle(spec.vehicleId);
    const tech = requireStaff(spec.technicianId);
    if (member.id !== vehicle.memberId) {
      throw new Error(`种子数据错误：车辆 ${vehicle.id} 不属于会员 ${member.id}`);
    }
    const discount = spec.discount ?? 0;
    const amount = Math.max(0, pkg.price - discount);
    const labels = defaultChecklist(pkg);
    const defaultDone = spec.status === 'pending' ? 0 : labels.length;
    const doneCount = spec.doneCount ?? defaultDone;
    const checklist = buildChecklist(labels, id, doneCount, spec.at);
    const events = buildEvents(spec.status, spec.at, `${pkg.price > 0 ? '已支付' : '无需支付'}`);
    const completedAt = spec.status === 'completed' ? addMinutes(spec.at, 156) : undefined;
    const order: Order = {
      id,
      memberId: member.id,
      vehicleId: vehicle.id,
      packageId: pkg.id,
      packageName: pkg.name,
      packageCategory: pkg.category,
      listAmount: pkg.price,
      originalAmount: pkg.originalPrice,
      discount,
      amount,
      status: spec.status,
      technicianId: tech.id,
      technicianName: tech.name,
      createdAt: spec.at,
      scheduledAt: spec.at,
      ...(completedAt ? { completedAt } : {}),
      paymentMethod: spec.paymentMethod,
      paid: true,
      pointsEarned: Math.floor(amount / 10),
      notes: spec.notes ?? '',
      checklist,
      events,
    };
    orders.push(order);
    return order;
  };

  const historyTemplates: Array<{
    packageId: string;
    memberId: string;
    vehicleId: string;
    technicianId: string;
    paymentMethod: PaymentMethod;
  }> = [
    { packageId: 'pkg-tsl-care', memberId: 'm-001', vehicleId: 'v-001', technicianId: 's-002', paymentMethod: 'card' },
    { packageId: 'pkg-tsl-cabin', memberId: 'm-002', vehicleId: 'v-002', technicianId: 's-002', paymentMethod: 'wechat' },
    { packageId: 'pkg-tsl-brake', memberId: 'm-003', vehicleId: 'v-003', technicianId: 's-002', paymentMethod: 'alipay' },
    { packageId: 'pkg-tsl-thermal', memberId: 'm-004', vehicleId: 'v-004', technicianId: 's-002', paymentMethod: 'wechat' },
    { packageId: 'pkg-tsl-tire', memberId: 'm-001', vehicleId: 'v-001', technicianId: 's-002', paymentMethod: 'card' },
    { packageId: 'pkg-lr-terrain', memberId: 'm-006', vehicleId: 'v-006', technicianId: 's-003', paymentMethod: 'card' },
    { packageId: 'pkg-de-care', memberId: 'm-007', vehicleId: 'v-007', technicianId: 's-003', paymentMethod: 'wechat' },
    { packageId: 'pkg-de-care', memberId: 'm-009', vehicleId: 'v-009', technicianId: 's-003', paymentMethod: 'alipay' },
    { packageId: 'pkg-detailing', memberId: 'm-008', vehicleId: 'v-008', technicianId: 's-005', paymentMethod: 'card' },
    { packageId: 'pkg-tsl-bms', memberId: 'm-005', vehicleId: 'v-005', technicianId: 's-002', paymentMethod: 'balance' },
    { packageId: 'pkg-de-care', memberId: 'm-010', vehicleId: 'v-010', technicianId: 's-003', paymentMethod: 'wechat' },
    { packageId: 'pkg-tsl-cabin', memberId: 'm-003', vehicleId: 'v-003', technicianId: 's-002', paymentMethod: 'wechat' },
  ];

  // Older completed history (oldest first so IDs read chronologically).
  for (let day = 26; day >= 2; day -= 1) {
    const count = day % 2 === 0 ? 2 : 1;
    for (let k = 0; k < count; k += 1) {
      const tpl = historyTemplates[(day * 5 + k * 7 + 3) % historyTemplates.length];
      if (!tpl) throw new Error('历史订单模板缺失');
      addOrder({
        at: isoAt(now, -day, k === 0 ? 10 : 15, k === 0 ? 20 : 40),
        memberId: tpl.memberId,
        vehicleId: tpl.vehicleId,
        packageId: tpl.packageId,
        technicianId: tpl.technicianId,
        paymentMethod: tpl.paymentMethod,
        status: 'completed',
      });
    }
    if (day === 12) {
      addOrder({
        at: isoAt(now, -day, 15, 10),
        memberId: 'm-009',
        vehicleId: 'v-009',
        packageId: 'pkg-black',
        technicianId: 's-004',
        paymentMethod: 'card',
        status: 'completed',
        notes: '黑卡储值到账 ¥12,000，专属顾问王琳跟进。',
      });
    }
    if (day === 9) {
      addOrder({
        at: isoAt(now, -day, 11, 0),
        memberId: 'm-005',
        vehicleId: 'v-005',
        packageId: 'pkg-tsl-inspect',
        technicianId: 's-002',
        paymentMethod: 'balance',
        status: 'completed',
        notes: '尽调发现单体压差偏高，建议 3 个月内复测并做 BMS 均衡。',
      });
    }
  }

  // Yesterday: ready for delivery, waiting on the owner.
  addOrder({
    at: isoAt(now, -1, 16, 10),
    memberId: 'm-003',
    vehicleId: 'v-003',
    packageId: 'pkg-tsl-brake',
    technicianId: 's-002',
    paymentMethod: 'card',
    status: 'ready',
    notes: '刹车油含水 3.2%，已更换 DOT4 制动液并完成四轮卡钳养护。',
  });

  // Today: 8 paid orders, ¥14,528 total.
  addOrder({
    at: isoAt(now, 0, 8, 30),
    memberId: 'm-010',
    vehicleId: 'v-010',
    packageId: 'pkg-de-care',
    technicianId: 's-003',
    paymentMethod: 'wechat',
    status: 'completed',
    notes: '长途自驾前全车检查，右后轮胎压已补至标准值。',
  });
  addOrder({
    at: isoAt(now, 0, 8, 50),
    memberId: 'm-002',
    vehicleId: 'v-002',
    packageId: 'pkg-tsl-cabin',
    technicianId: 's-002',
    paymentMethod: 'wechat',
    status: 'ready',
    notes: '更换活性炭滤芯与 AC 干燥剂，蒸发箱可视清洁完成，出风温度 7.8℃。',
  });
  addOrder({
    at: isoAt(now, 0, 9, 10),
    memberId: 'm-006',
    vehicleId: 'v-006',
    packageId: 'pkg-lr-terrain',
    technicianId: 's-003',
    paymentMethod: 'card',
    status: 'completed',
    notes: '空气悬挂高度与气密正常，全地形反馈系统重新标定。',
  });
  addOrder({
    at: isoAt(now, 0, 9, 15),
    memberId: 'm-007',
    vehicleId: 'v-007',
    packageId: 'pkg-de-care',
    technicianId: 's-003',
    paymentMethod: 'balance',
    status: 'in_progress',
    doneCount: 3,
    notes: '机油机滤已更换，制动液检测中，电瓶健康度 82%。',
  });
  addOrder({
    at: isoAt(now, 0, 9, 20),
    memberId: 'm-008',
    vehicleId: 'v-008',
    packageId: 'pkg-detailing',
    technicianId: 's-005',
    paymentMethod: 'alipay',
    status: 'completed',
    notes: '漆面抛光还原 + 9H 镀晶，车主确认交车。',
  });
  addOrder({
    at: isoAt(now, 0, 9, 40),
    memberId: 'm-001',
    vehicleId: 'v-001',
    packageId: 'pkg-tsl-care',
    technicianId: 's-002',
    paymentMethod: 'balance',
    status: 'in_progress',
    doneCount: 4,
    notes: '车主关注 BMS 与热管理数据，施工完成后附数据截图。',
  });
  addOrder({
    at: isoAt(now, 0, 10, 10),
    memberId: 'm-004',
    vehicleId: 'v-004',
    packageId: 'pkg-tsl-bms',
    technicianId: 's-002',
    paymentMethod: 'wechat',
    status: 'pending',
    notes: '首年三电体检，车主希望重点看快充占比与单体一致性。',
  });
  addOrder({
    at: isoAt(now, 0, 10, 20),
    memberId: 'm-009',
    vehicleId: 'v-009',
    packageId: 'pkg-de-care',
    technicianId: 's-003',
    paymentMethod: 'card',
    status: 'pending',
    notes: '预约 10:30 到店，基础保养 B + 制动检测。',
  });

  return { orders, nextSeq: seq };
}

function buildAppointments(now: Date): Appointment[] {
  const today = dayKeyOffset(now, 0);
  const tomorrow = dayKeyOffset(now, 1);
  const mk = (
    id: string,
    date: string,
    time: string,
    input: Omit<
      Appointment,
      'id' | 'date' | 'time' | 'durationMinutes' | 'status' | 'createdAt' | 'source' | 'notes'
    > & {
      durationMinutes?: number;
      status?: Appointment['status'];
      source?: Appointment['source'];
      notes?: string;
      createdOffset?: number;
    },
  ): Appointment => ({
    id,
    date,
    time,
    memberId: input.memberId,
    customerName: input.customerName,
    phone: input.phone,
    vehicleId: input.vehicleId,
    vehicleLabel: input.vehicleLabel,
    packageId: input.packageId,
    serviceName: input.serviceName,
    durationMinutes: input.durationMinutes ?? 90,
    technicianName: input.technicianName,
    status: input.status ?? 'booked',
    notes: input.notes ?? '',
    source: input.source ?? 'app',
    createdAt: isoAt(now, input.createdOffset ?? -1, 17, 30),
  });

  return [
    mk('ap-0001', today, '09:00', {
      memberId: 'm-010',
      customerName: '苏漫',
      phone: '13717680952',
      vehicleId: 'v-010',
      vehicleLabel: '大众 途昂 · 京A·3R8P1',
      packageId: 'pkg-de-care',
      serviceName: '德系精养 + 长途检查',
      technicianName: '张磊',
      status: 'completed',
      source: 'phone',
      notes: '已完成接待并交付，车主确认长途前检查。',
      createdOffset: -2,
    }),
    mk('ap-0002', today, '09:30', {
      memberId: 'm-001',
      customerName: '陈屿',
      phone: '13811729046',
      vehicleId: 'v-001',
      vehicleLabel: '特斯拉 Model Y · 京AD·58217',
      packageId: 'pkg-tsl-care',
      serviceName: '特斯拉精工无忧年卡',
      technicianName: '李维',
      status: 'arrived',
      notes: '重点核对 BMS 数据与热管理，附数据截图。',
      createdOffset: -3,
    }),
    mk('ap-0003', today, '10:30', {
      memberId: 'm-009',
      customerName: '顾南乔',
      phone: '18511623094',
      vehicleId: 'v-009',
      vehicleLabel: '奔驰 GLC 300 L · 京A·5T9H6',
      packageId: 'pkg-de-care',
      serviceName: '德系精养 + 制动检测',
      technicianName: '张磊',
      status: 'booked',
      notes: '偏好上午到店，当天交车。',
      createdOffset: -2,
    }),
    mk('ap-0004', today, '14:00', {
      memberId: 'm-004',
      customerName: '沈清和',
      phone: '13581916402',
      vehicleId: 'v-004',
      vehicleLabel: '特斯拉 Model Y · 京AD·90318',
      packageId: 'pkg-tsl-bms',
      serviceName: '三电深度体检',
      technicianName: '李维',
      notes: '首年体检，重点看快充占比与单体一致性。',
      createdOffset: -2,
    }),
    mk('ap-0005', today, '15:30', {
      memberId: 'm-005',
      customerName: '江砚',
      phone: '13701369885',
      vehicleId: 'v-005',
      vehicleLabel: '特斯拉 Model 3 · 京AD·11209',
      packageId: 'pkg-tsl-bms',
      serviceName: '三电深度体检（电池预警）',
      technicianName: '李维',
      source: 'phone',
      notes: '重点复查单体压差 38mV、充电口温升与 12V 低压电池。',
      createdOffset: -1,
    }),
    mk('ap-0006', today, '16:30', {
      memberId: 'm-006',
      customerName: '赵启明',
      phone: '13911645372',
      vehicleId: 'v-006',
      vehicleLabel: '路虎 Range Rover Velar · 京A·8K3D2',
      packageId: 'pkg-lr-terrain',
      serviceName: '全地形养护复检',
      technicianName: '张磊',
      source: 'phone',
      notes: '复查空气悬挂高度与全地形模式。',
      createdOffset: -1,
    }),
    mk('ap-0007', tomorrow, '10:00', {
      memberId: 'm-002',
      customerName: '林知夏',
      phone: '13910883261',
      vehicleId: 'v-002',
      vehicleLabel: '特斯拉 Model 3 · 京AD·30691',
      packageId: 'pkg-tsl-cabin',
      serviceName: '空调净舱复检',
      technicianName: '李维',
      notes: '复查出风温度与空调异味。',
    }),
    mk('ap-0008', tomorrow, '14:30', {
      memberId: 'm-011',
      customerName: '唐可',
      phone: '18811266740',
      vehicleId: 'v-011',
      vehicleLabel: '大众 ID.4 CROZZ · 京AD·60277',
      packageId: 'pkg-de-care',
      serviceName: '德系精养（首保）',
      technicianName: '张磊',
      notes: '新会员首次到店，先做全车检查。',
    }),
    mk('ap-0009', tomorrow, '16:00', {
      memberId: 'm-008',
      customerName: '罗一舟',
      phone: '13810296673',
      vehicleId: 'v-008',
      vehicleLabel: '宝马 X5 · 京A·6V2N9',
      packageId: 'pkg-detailing',
      serviceName: '漆面精护咨询',
      technicianName: '周航',
      notes: '评估漆面状况与镀晶方案。',
    }),
  ];
}

export function createSeedState(now: Date = new Date()): AdminState {
  const packages = buildPackages(now);
  const members = buildMembers(now);
  const vehicles = buildVehicles(now);
  const appointments = buildAppointments(now);
  const { orders, nextSeq: nextOrderSeq } = buildOrders(now, packages, members, vehicles, SEED_STAFF);

  return {
    version: 1,
    members,
    vehicles,
    packages,
    orders,
    appointments,
    staff: SEED_STAFF,
    settings: {
      theme: 'light',
      notifications: {
        readyOrder: true,
        appointment: true,
        maintenance: true,
        birthday: false,
      },
      store: {
        name: '北京纵横驰骋汽车技术有限公司',
        branch: '西北旺分店',
        address: '北京市海淀区西北旺镇永丰路 12 号',
        phone: '010-8288 6626',
        hours: '08:30 – 19:00',
        bays: 6,
        monthlyTarget: 100000,
      },
    },
    nextSeq: {
      member: 12,
      vehicle: 12,
      order: nextOrderSeq,
      package: 12,
      appointment: 10,
    },
  };
}

/** Convenience for tests and form defaults: today's local day key. */
export function todayKey(now: Date = new Date()): string {
  return dayKeyOffset(now, 0);
}

export function defaultNextServiceDate(now: Date = new Date(), days = 30): string {
  return dayKeyOffset(now, days);
}

export { isoFromDayTime };
