# 纵横驰骋 · 西北旺会员后台

北京纵横驰骋汽车技术有限公司 **西北旺分店** 的移动端优先会员后台管理系统。纯前端应用，默认超管店长 **何金良** 视角、默认 **浅色模式**，聚焦特斯拉深度养护，同时覆盖路虎、宝马、奔驰、大众等品牌套餐。

## 在线访问（GitHub Pages）

- 站点：<https://beibei-csfan.github.io/zongheng-xibeiwang-admin/>
- 仓库：<https://github.com/beibei-csfan/zongheng-xibeiwang-admin>
- 部署：推送 `main` 自动触发 `.github/workflows/deploy-pages.yml`（`bun install --frozen-lockfile` → `bun run typecheck` → `bunx vite build --base=/zongheng-xibeiwang-admin/` → 复制 `dist/index.html` 为 `dist/404.html` 做 SPA 深链回退 → `actions/deploy-pages@v4`）。
- 纯静态托管不提供 `/api/health`；本应用数据全部在浏览器 `localStorage`，不依赖后端接口。

## 快速开始

```bash
git clone https://github.com/beibei-csfan/zongheng-xibeiwang-admin.git
cd zongheng-xibeiwang-admin
bun install        # bun.lock 已指向公网 registry.npmjs.org，CI 可直接安装
bun run dev        # http://localhost:5173
```

| 命令 | 作用 |
|------|------|
| `bun run dev` | 本地开发（端口 5173，host 0.0.0.0） |
| `bun run typecheck` | 严格类型检查（`tsc --noEmit`） |
| `bun run build` | 生产构建到 `dist/` |
| `bun run preview` | 预览构建产物（端口 4173） |
| `bun run start` | Bun 静态托管 `dist/`（端口 3000，带 `/api/health` 与 SPA 回退） |
| `bun test` | 运行 store / reducer / selector / 工具函数单元测试 |

> 如需用腾讯镜像加速本地安装，可加 `--registry=https://mirrors.tencentyun.com/npm/`（末尾 `/` 必须保留）；但不要把被改写为内网 tarball 地址的 `bun.lock` 提交，否则 GitHub Actions 无法解析。

## 核心能力

- **工作台 `/`**：今日营收英雄卡（近 7 日营收曲线 + 本月目标进度）、快捷操作（开单 / 新增会员 / 预约登记 / 售卡）、特斯拉专修看板（5 台在管，按风险排序）、今日到店日程（一键到店签到）、施工进度、热门套餐、在管车型环图。
- **特斯拉专修中心 `/tesla`**：六维专修检测标准（三电 / 热管理 / 制动 / 轮胎底盘 / 座舱空气 / 充电系统）、在管特斯拉健康榜单、特斯拉专享套餐、北京用车养护笔记。
- **会员档案 `/members`**：姓名 / 手机号 / 车牌 / 车型搜索、品牌与等级筛选、会员卡列表。`/members/:id` 提供黑/金/银/星享会员卡、储值余额与积分、累计消费、名下车辆、特斯拉三电健康档案、健康预警、消费与施工时间线；支持开单、售卡/续费、储值、编辑、添加车辆。
- **服务工单 `/orders`**：移动端状态筛选列表 / 桌面端四列看板（待接车 / 施工中 / 待交付 / 已完成），支持开单、施工清单逐项确认、自动状态流转、完成施工、交付归档、待接车取消退款。
- **预约日程 `/appointments`**：7 天日期条、待到店 / 已到店 / 已接待流转、到店签到、预约转开单、新增预约与取消预约。
- **套餐中心 `/packages`**：11 个演示套餐（特斯拉专享 7 个 + 路虎全地形 + 德系精养 + 漆面精护 + 黑卡储值），支持分类筛选、搜索、新建、编辑、上下架与售卡开单。
- **我的 `/me`**：何金良超管店长身份卡、门店资料编辑、团队成员、主题模式（默认浅色 / 深色）、通知偏好、JSON 数据导出、重置演示数据。
- **全局能力**：`⌘K` / `/` 或顶栏搜索打开全局搜索（会员 / 车辆 / 工单 / 套餐）；消息中心根据待交付、今日预约与特斯拉健康预警实时生成提醒；所有数据保存在浏览器 `localStorage`（键 `zhzc-xibei-admin-v1`）。

## 特斯拉专业深度

- **三电档案字段**：电池 SOH、表显满电续航、BMS 单体压差、高压绝缘阻值、车机版本、上次 BMS 检测时间。
- **北京气候场景**：热泵 / 八通阀、PTC 暖风车型（2019 Model 3）、冷却液、座舱滤芯与 AC 干燥剂、充电口温升、16V 锂电 / 12V 铅酸低压电池。
- **能量回收与制动**：卡钳拆解清洁润滑、导向销、刹车片/盘厚度、DOT4 刹车油含水率（≥3% 建议更换、>2% 进入观察区间）。
- **轮胎底盘**：Model Y 19 英寸冷胎 2.9 bar 标牌值、四轮胎压差、花纹深度与偏磨、每 1 万公里轮胎换位建议、四轮定位。
- **演示数据**：5 台特斯拉（陈屿 Model Y、林知夏 Model 3、周牧野 Model S、沈清和 Model Y、江砚 2019 Model 3 高风险案例），健康预警由数据实时推导而非写死文案。
- **养护建议说明**：应用内建议为“纵横六维检测标准 / 纵横养护建议”，具体施工以车辆提示与到店实测数据为准。

## 设计系统

- **风格**：Precision Atelier（精密汽车工坊 / 诊断仪器）—— 暖白纸感画布、石墨黑英雄卡、细线白卡、荧光绿（volt）诊断强调色、铜色 / 赛车红预警；默认浅色，深色模式由同一套 CSS token 覆盖。
- **字体**：通过 Fontsource 自托管 Noto Sans SC Variable（中文）、Space Grotesk Variable（数字/拉丁展示）、JetBrains Mono Variable（技术标签）。
- **响应式**：`< 1024px` 底部 5 栏 Tab（工作台 / 会员 / 工单 / 套餐 / 我的）+ 顶部栏；`≥ 1024px` 固定侧边栏；`≥ 1280px` 工作台 12 栏 Bento 布局；弹层在移动端为底部抽屉、桌面端为居中弹窗。
- **可访问性**：可见焦点环、44px 触控目标、表单可见标签与就近错误提示、`role="switch"` / `aria-checked`、弹窗焦点陷阱与 Esc 关闭、`prefers-reduced-motion` 降级、语义化标题层级。
- **Favicon / App Icon**：由 draw skill 生成并校准为品牌三色（石墨 `#14181B` + 米白 `#F7F6F2` + 荧光绿 `#C9F24B`）的 Z 形道路徽标；输出 `favicon.ico`、16/32/48 PNG、`apple-touch-icon.png`、PWA 192/512 图标与 `site.webmanifest`。

## 目录结构

```
src/
  App.tsx                 路由与 AntD ConfigProvider
  main.tsx                字体 / 全局样式 / AdminProvider 入口
  theme.ts                AntD 主题令牌
  config/                 应用常量、品牌/等级/套餐分类/状态元数据
  data/seed.ts            演示数据种子（11 会员 / 11 车辆 / 11 套餐 / 49 工单 / 9 预约）
  store/                  applyAction 纯 reducer、localStorage Provider、selectors、单测
  utils/                  日期、格式化、校验、特斯拉健康规则与六维知识库
  layouts/AppShell.tsx    侧边栏 / 顶栏 / 底部导航 / 消息面板 / 全局搜索入口
  components/             UI 基础件、Sheet、图表、业务弹层、特斯拉组件
  pages/                  Dashboard / Tesla / Members / MemberDetail / Orders / OrderDetail / Appointments / Packages / Settings / NotFound
  styles/                 tokens / shell / pages / pages-ops / responsive
public/                   favicon.ico、favicon-16/32/48、apple-touch-icon、icon-192/512、site.webmanifest
server/index.ts           可选的 Bun 生产静态服务
```

## 数据与重置

- 所有演示数据（会员、车辆、套餐、工单、预约、团队、设置）位于 `src/data/seed.ts`，业务流转由 `src/store/reducer.ts` 的纯函数 `applyAction` 处理。
- 新增 / 编辑 / 开单 / 储值 / 扣款退款 / 套餐上下架 / 预约签到 / 主题切换等都会即写 `localStorage`，刷新后保留。
- 在 **我的 → 数据管理** 可导出 JSON 备份或一键重置为初始演示状态（恢复浅色模式）。
- 无后端、无登录；当前工作台固定为超管店长何金良，演示环境不提供真实支付与短信通知。

## 验证

```bash
bun run typecheck
bun test
bun run build
```

- 单元测试覆盖：种子完整性、今日营收 / 周趋势 / 车型结构推导、特斯拉预警分级、会员与车辆新增校验、充值积分、开单余额校验与扣款、施工清单自动流转、取消退款、套餐 CRUD 与上下架、预约状态机、主题与重置。
- 真实浏览器 QA（Playwright）：S1–S6 核心业务流程、全局搜索 / 消息中心 / 储值 / 加车 / 取消退款 / 编辑套餐 / 门店资料、320–1440 宽度 70 组路由无横向溢出、44px 触控目标审计、浅色 / 深色与桌面 / 移动端截图。
