# 架构说明（ARCHITECTURE）

> 最后核对：2026-12-30。本文档依据当前实际源码、配置与测试结果编写
> （`npm run test`：7 个测试文件 / 49 项测试通过；`npm run build`：类型检查 + 构建通过）。
> 若代码与本文档不一致，以代码为准，并请同步更新本文档。

## 1. 项目概览

- **形态**：纯静态本地单页应用（个人使用），Windows + Google Chrome 为主要适配环境。
- **技术栈**：Vue 3.5（Composition API + `<script setup>`）、TypeScript 6（strict）、Vite 8、Vitest 5、CSS 自定义属性（无 SCSS）、`lucide-vue-next` 图标、`@fontsource` 本地打包字体（Unbounded + Noto Sans SC）。
- **明确不引入**：`vue-router`、`Pinia`、后端 / 数据库 / 登录 / 云服务、运行时网络请求（不抓取 LeetCode、无任何 fetch）。
- **依赖清单**（`package.json`）：

| 依赖 | 版本 | 用途 |
| --- | --- | --- |
| `vue` | ^3.5.48 | 视图框架（运行时唯一依赖之一） |
| `lucide-vue-next` | ^1.0.0 | 图标组件 |
| `@fontsource/unbounded` | ^6.0.1 | 数字/英文展示字体（500/600/700） |
| `@fontsource/noto-sans-sc` | ^6.0.1 | 中文与正文字体（400/500/700/900） |
| `vite` / `@vitejs/plugin-vue` | ^8.4.6 / ^6.1.2 | 构建与开发服务器 |
| `typescript` / `vue-tsc` | ^6.0.3 / ^3.4.5 | 类型检查（`vue-tsc --noEmit`） |
| `vitest` | ^5.1.2 | 单元测试（`vitest run`，`vite.config.ts` 内配置 `setupFiles`） |

- **npm 脚本**：`dev`（vite，端口 5173）、`build`（`vue-tsc --noEmit && vite build`）、`preview`、`typecheck`、`test`（`vitest run`）。
- **Node 要求**：20.19+ 或 22+（Vite 8 要求；本机在 Node 22.14 上验证）。

## 2. 目录结构

```
LeetCodeTracker/
├─ index.html                 入口 HTML（lang=zh-CN、favicon、meta description）
├─ vite.config.ts             Vite + Vitest 配置（vue 插件、端口 5173、测试 setupFiles）
├─ tsconfig.json              TS strict 配置（bundler 解析、noUnusedLocals/Parameters）
├─ package.json               scripts 与依赖
├─ README.md                  使用与启动说明
├─ CLAUDE.md                  项目长期开发规则 + 文档索引 + 文档维护机制
├─ docs/                      长期维护文档（本目录）
│  ├─ ARCHITECTURE.md         当前真实技术架构（本文档）
│  ├─ DECISIONS.md            重要技术决策与原因
│  ├─ CHANGELOG.md            版本变更记录
│  └─ KNOWN_ISSUES.md         已知问题、限制与技术债务
├─ prep/                      原始需求基线（PRD 与 Agent 执行指令，保留不改）
├─ design/                    设计资料（非运行代码）：V2 设计文档、可交互原型 HTML、预览图、封面参考图
├─ public/favicon.svg         站点图标
├─ scripts/                   本机部署（非运行时代码）
│  ├─ serve.mjs               Node 内置模块静态服务器：服务 dist/，仅绑定 127.0.0.1，端口 5173，--open 打开 Chrome
│  ├─ start-tracker.bat       一键启动（dist 缺失时先构建）→ 桌面快捷方式「HOT 100 刷题记录」指向它
│  ├─ build-and-start.bat     重新构建并启动（改代码后用）
│  └─ tracker.ico             桌面快捷方式图标
└─ src/
   ├─ main.ts                 入口：引入字体与全局样式 → initUserData() → mount App
   ├─ App.vue                 页面组装：AppHeader + main(HeroPrism + 分类列表) + BaseToast
   ├─ style.css               全局基础样式、.grad-text、通用 .btn 家族、reduced-motion
   ├─ vite-env.d.ts           Vite 类型声明与 *.vue 模块声明
   ├─ styles/tokens.css       设计令牌（颜色、渐变、圆角、字体、阴影、缓动）
   ├─ types/
   │  ├─ bank.ts              静态题库类型 Category / Problem
   │  ├─ user.ts              用户数据类型 StudyRecord / LongTermNote / AppSettings / UserData + 常量
   │  └─ ui.ts                PrismFacet（百瓣虹彩环视图模型）
   ├─ data/
   │  ├─ hot100.ts            官方 Hot 100 静态题库（17 分类、100 题，只读）
   │  └─ hot100.spec.ts       题库完整性/顺序/锚点校验测试
   ├─ utils/                  纯函数（无 Vue、无 DOM 依赖，易于单测）
   │  ├─ progress.ts          完成判定、计数、完成率、目标校验（+ progress.spec.ts）
   │  ├─ prism.ts             百瓣光谱取色插值（+ prism.spec.ts）
   │  ├─ datetime.ts          时间展示/原生 datetime-local 互转（+ datetime.spec.ts）
   │  └─ id.ts                createId()：crypto.randomUUID 优先，回退时间戳+随机串
   ├─ services/               与外部（LocalStorage / 文件）交互的封装层
   │  ├─ validation.ts        validateUserDataShape：用户数据结构校验与规范化（存储与导入共用）
   │  ├─ storage.ts           LocalStorage 读取/写入/错误分类/损坏副本保留（+ storage.spec.ts）
   │  └─ backup.ts            JSON 导出构造/下载、备份文本解析与校验（+ backup.spec.ts）
   ├─ stores/tracker.ts       全局唯一响应式用户数据 + 所有写操作 + 持久化回滚 + 派生统计（+ tracker.spec.ts）
   ├─ composables/useToast.ts 全局 Toast 状态（toast reactive、showToast、hideToast）
   ├─ components/
   │  ├─ AppHeader.vue        顶栏：品牌、目标次数 popover、数据备份菜单、导入确认/失败弹窗、隐藏 file input
   │  ├─ HeroPrism.vue        Hero：标题、百瓣虹彩环容器、环心两个指标、星芒、图例
   │  ├─ PrismRing.vue        100 棱面 SVG 环（含发光副本与环心圆盘）
   │  ├─ CategoryCard.vue     分类卡（常开）：头部信息 + 题目列表 + 手风琴状态
   │  ├─ ProblemRow.vue       题目行：状态位/链接/笔记图标/章点/分数/箭头 + 键盘交互
   │  ├─ ProblemDetail.vue    展开面板（4:6）：刷题记录 CRUD、长期笔记 CRUD
   │  └─ BaseToast.vue        底部居中 Toast
   └─ test/setup.ts           测试环境内存版 localStorage 模拟（Vitest setupFiles）
```

## 3. 运行时结构与组件关系

### 3.1 启动流程

1. `index.html` → `src/main.ts`。
2. `main.ts` 引入 `@fontsource` 字体 CSS（Unbounded 500/600/700、Noto Sans SC 400/500/700/900）与 `src/style.css`（内部 `@import './styles/tokens.css'`）。
3. 调用 `initUserData()`（`stores/tracker.ts`）：从 LocalStorage 读取并校验 → 还原到响应式 `userData`；空数据则用默认值；读取失败则提示并保持空数据（见 §6.4）。
4. `createApp(App).mount('#app')`。

### 3.2 路由

**没有路由**。项目是单页面：`App.vue` 直接渲染顶栏、Hero、题目列表与 Toast，页面锚点只有 `#top`（点品牌回到顶部）。不存在其它页面或视图切换。

### 3.3 组件树（含 props / 事件）

```
App.vue
├─ AppHeader.vue                         （无 props；自选自 store/services/toast）
│   ├─ 顶栏：品牌 + “每题目标” popover + “数据备份”菜单（导出 / 导入）
│   ├─ <input type="file" class="file-input" hidden>  （触发导入）
│   └─ 多根节点：overlay + 导入确认弹窗 / 校验失败弹窗（渲染在 header 之外，避免 backdrop-filter 影响 fixed 定位）
├─ <main :key="uiEpoch">                 （导入成功后 uiEpoch++ 重挂载，重置手风琴/编辑态）
│   ├─ HeroPrism.vue
│   │   └─ PrismRing.vue                 props: facets: readonly PrismFacet[]
│   └─ CategoryCard.vue × 17             props: category, problems, hue
│       ├─ ProblemRow.vue × n            props: problem, reps, target, completed, hasNote, expanded；emit: toggle
│       └─ ProblemDetail.vue（仅展开题） props: problem
└─ BaseToast.vue                         （读 useToast 全局状态）
```

### 3.4 状态归属

| 状态 | 位置 | 说明 |
| --- | --- | --- |
| 用户数据（目标、记录、笔记） | `stores/tracker.ts` 的 `userData`（module 级 `reactive`） | 唯一数据源；所有写操作都经 store 函数并持久化 |
| 派生统计 | `stores/tracker.ts` 的 `completedCount`、`overallRate`、`targetReps`（computed） | 由真实记录 + 目标实时计算 |
| Toast | `composables/useToast.ts` 的 `toast` | 单条全局提示 |
| 界面重挂载纪元 | `stores/tracker.ts` 的 `uiEpoch`（ref） | 导入成功后 `bumpUiEpoch()` |
| 手风琴展开题 | `CategoryCard.vue` 本地 `openProblemId` | 每个分类独立；**同分类一次只展开一题**；刷新/重挂载后重置 |
| 记录编辑/删除确认、笔记编辑/删除确认 | `ProblemDetail.vue` 本地 ref | 组件卸载即丢弃（未保存草稿会丢失，见 KNOWN_ISSUES） |
| popover/弹窗开关、目标草稿 | `AppHeader.vue` 本地 ref | Esc / 点击外部关闭 popover；弹窗 Esc / overlay 关闭 |

### 3.5 数据流（一次写操作）

```
组件事件（如点击「完成一次」）
  → store 动作（如 addRecord）
      1) snapshot = JSON.stringify(userData)
      2) 修改 userData（reactive）
      3) saveUserData(userData) → localStorage.setItem(STORAGE_KEY, JSON)
      4) 失败：applyUserData(JSON.parse(snapshot)) 回滚 + showToast('保存失败：…本次操作未生效', 'error', 0) + 返回失败
  → 成功后：userData 响应式更新 → computed 重新计算 → Hero 环 / 指标 / 分类计数 / 行状态 / 详情 全部自动刷新
```

组件层不直接读写 LocalStorage；`services/storage.ts` 是唯一读写入口。

## 4. 核心业务逻辑

### 4.1 完成判定与统计（`utils/progress.ts` + `stores/tracker.ts`）

- `isProblemCompleted(records, target)`：`target > 0 && records.length >= target`（**记录数 ≥ 全局目标次数即已完成**；超过仍算已完成）。
- `countCompleted(problemIds, recordsByProblem, target)`：遍历 100 道题统计已完成题目数。
- `completionRate(completed, total)`：`Math.round(completed / total * 100)`，返回整数百分比（100 题时即 `x%`）。
- `repsOf(records)`：记录数组长度（缺失按 0）。
- `isValidTarget(v)`：整数且 ≥ 1。
- `stores/tracker.ts`：`completedCount` / `overallRate` 为 computed，读取 `userData.records` 与 `userData.settings.targetReps`，任意变化即时重算。
- 首页**只展示**「已完成题目 x / 100」与「整体完成率 x%」两个指标；不展示累计刷题次数。

### 4.2 全局目标次数

- `userData.settings.targetReps`，默认 3（`DEFAULT_TARGET_REPS`）。
- `setTargetReps(target)`：先 `isValidTarget` 校验；与当前值相同直接返回 `true`（不写存储）；否则快照 → 修改 → `commitOrRollback`。
- 修改目标**只重新判定完成状态**，不修改或删除任何 `records`。
- UI（`AppHeader.vue`）：预设 3 次 / 5 次 / 自定义正整数；自定义为空或非法时内联错误「请输入正整数（≥ 1）」，不关闭弹窗、不落库。

### 4.3 刷题记录

- `addRecord(problemId, completedAt = new Date())`：`createId()` 生成唯一 ID，`completedAt.toISOString()`（**ISO 8601 UTC 字符串**）；追加到 `userData.records[problemId]`（不存在则新建数组）；返回新记录或 `null`（写入失败已回滚）。
- `updateRecordTime(problemId, recordId, completedAt)`：只更新对应记录的 `completedAt`；记录不存在或时间非法返回 `false`。
- `deleteRecord(problemId, recordId)`：**经用户确认的 MVP 边界扩展**；从数组移除；删空后 `delete userData.records[problemId]`；失败回滚返回 `false`。
- 界面：`ProblemDetail.vue`
  - 「完成一次」→ `addRecord` → 新记录行高亮（`freshIn`）、章点点亮（`pipIn`）、Toast「已记录第 N 次完成 · 时间」；若本次使题目从「未完成 → 完成」，Toast 改为「已点亮一瓣：「题目」刷满 N 次」，同时：
    - 行状态位序号 → 全息通关章（`sealIn` 动画）
    - 本行闪光（`ProblemRow` watch `completed` → `.flash` / `rowFlash`）
    - 章点由日落渐变切为青绿渐变（`.pip.on.done`）
    - Hero 环对应棱面点亮（`facet.lit` + 发光副本 + `litIn` 动画）
    - 分类分段对应段点亮（`.cat-segs i.done` / `segIn`）
  - 铅笔 → 该行编辑态：`datetime-local` 输入 + `✓ 保存` / `🗑 删除` / `✕ 取消编辑`（`rec-ok` / `rec-del` / `rec-cancel`）；编辑框为内描边（避免记录列表 `overflow-y: auto` 裁切）。
  - 删除记录：先原位确认「删除这条记录？」`[取消] [删除]`；确认后删除并重算；若因此从已完成退回未完成，Toast「已删除第 N 次记录，该题不再计入已完成」。
  - 时间显示用本地时区 `YYYY-MM-DD HH:mm`（`formatDateTime`）；`datetime-local` 值与 ISO 互转见 `utils/datetime.ts`。
  - 记录数超过目标：分数显示 `reps/target`（如 `4/3`）并追加 `+n` 小标签。
  - 顺序：按数组顺序显示为「第 1 次、第 2 次…」，编辑时间不重排，删除后序号顺延。
  - 记录列表容器 `max-height: 300px` 可滚动。

### 4.4 长期笔记

- 每题一份：`userData.notes[problemId] = { content, updatedAt }`；不保留历史。
- `saveNote(problemId, content, updatedAt = new Date())`：`content.trim()` 为空返回 `null`（不保存）；否则覆盖保存并持久化；失败回滚返回 `null`。
- `deleteNote(problemId)`：`delete userData.notes[problemId]`；不存在返回 `false`。
- `hasNote(problemId)`：存在且 `content.trim()` 非空 → 题目行显示静态笔记图标（无悬停预览）。
- 界面：`ProblemDetail.vue` 右栏——空状态「添加笔记」→ 原位 textarea +「保存笔记」（空白时禁用）/「取消」；已有笔记时显示正文 + 「最后编辑于 … · 每题只保留一份笔记」+ `编辑` / `删除`；删除为原位二次确认「确认删除笔记？」`[取消] [删除]`（删除为玫红实心按钮 `.btn-danger-fill`，保持在原「删除」位置）。

### 4.5 界面层数据获取

- `HeroPrism.vue`：`facets = PROBLEMS.map(p => ({ key, label: '题目 · 已点亮/未点亮 reps/target', lit: isProblemCompleted(recordsFor(p.id), targetReps.value) }))`。
- `CategoryCard.vue`：`rows = problems.map(p => ({ problem, reps: repsFor(p.id), completed: isCompleted(p.id), hasNote: hasNote(p.id) }))`；`doneCount` 用于分段与计数。
- `PrismRing.vue`：`items` 计算每个棱面角度 `i * 360 / total`、点亮色 `prismColorAt(i, total)`、错峰延迟 `(i % 10) + floor(i / 10)`；`litItems` 额外渲染模糊发光副本（`filter id="prism-glow"`）。

### 4.6 持久化、错误与回滚（`services/storage.ts` + `stores/tracker.ts`）

- LocalStorage 键：
  - `leetcode-hot100-tracker:user-data`：主数据（JSON 序列化的 `UserData`）。
  - `leetcode-hot100-tracker:unreadable-backup`：主数据无法解析/校验失败时保留的原始字符串（只在首次失败时写入，不覆盖已有副本）。
- `loadStoredUserData()` 返回：`{status:'empty'} | {status:'ok', data} | {status:'error', error}`；解析/校验失败不修改或清除主键原值。
- `saveUserData(data)` 返回 `{ok:true} | {ok:false, error}`；捕获异常并分类：`QuotaExceededError` / `NS_ERROR_DOM_QUOTA_REACHED` → 「浏览器本地存储空间不足」，其它 → 「浏览器本地存储不可用（可能被禁用）」。
- `commitOrRollback(snapshot)`（store 内部）：保存失败 → 恢复快照 → `showToast('保存失败：<原因>。本次操作未生效', 'error', 0)`（`duration=0` 不自动消失）→ 返回 `false`。
- `initUserData()`：`empty` 直接用默认空数据；`ok` 应用数据；`error` → 不改动存储、按空数据启动并 `showToast('本地数据读取失败：<原因>。已按空数据启动，原有存储内容未被覆盖', 'error', 8000)`。
- 写操作返回值语义：`addRecord` / `saveNote` 失败返回 `null`；`setTargetReps` / `updateRecordTime` / `deleteRecord` / `deleteNote` 失败返回 `false`（组件仅在成功时再弹成功 Toast，避免误导）。

### 4.7 JSON 导入 / 导出（`services/backup.ts` + `AppHeader.vue`）

**导出**（顶栏「数据备份 → 导出备份」）：

1. `buildBackupObject(data, now)` 深拷贝生成 `BackupFile`：`{ app: 'leetcode-hot100-tracker', schemaVersion, exportedAt: ISO, settings, records, notes }`。
2. `exportBackupFile(data)`：`JSON.stringify(payload, null, 2)` → `Blob` → 临时 `<a download>` 触发下载；文件名 `leetcode-hot100-backup-YYYY-MM-DD.json`（本地日期）；1.5s 后 `revokeObjectURL`。
3. 成功 Toast「已导出 <文件名>」。

**导入**（顶栏「数据备份 → 导入备份」）：

1. 触发隐藏 `<input type="file" accept=".json,application/json">`；选择后 `file.text()` 读取（失败 → 错误弹窗「无法读取文件内容，请重试」）；读后清空 input.value 以便重复选同一文件。
2. `parseBackupText(text)`：
   - `JSON.parse` 失败 → `['文件不是有效的 JSON，无法解析']`。
   - `validateBackupPayload(parsed)`：根对象检查 → `app === 'leetcode-hot100-tracker'` → `exportedAt`（可选；存在则必须能解析为有效时间）→ `validateUserDataShape`（见 §6.3）。
3. 校验失败：显示「这个备份文件用不了」弹窗（列出最多 6 条原因，其余折叠为「…以及另外 N 个问题」；提示「原有数据未受影响，当前本地进度与笔记保持不变。」；`知道了` 按钮；不修改任何数据）。
4. 校验通过：显示「确认导入备份？」弹窗——文件名 + 四格摘要（导出时间 / 目标次数 / 刷题记录条数 / 长期笔记条数）+ 警示「导入会完整替换当前本地数据。这台电脑上现有的 100 道题进度与笔记都会被覆盖，且无法撤销。」；按钮 `取消，保留当前数据`（初始焦点）/ `确认替换`。
5. `确认替换` → `replaceUserData(data)`：快照 → `applyUserData`（**完整替换，不做合并**）→ `commitOrRollback`（存储失败回滚并提示，原数据保持）。
6. 成功 → 关闭弹窗 → `bumpUiEpoch()` 使 `<main>` 重挂载（重置手风琴/编辑态）→ Toast「导入成功，已恢复全部刷题进度与笔记」。
7. 取消（按钮 / Esc / 点击遮罩）→ 关闭弹窗，数据不变。

## 5. 数据模型

### 5.1 静态题库（`src/types/bank.ts`、`src/data/hot100.ts`）

```ts
interface Category { id: string; name: string; order: number }          // order 1..17，官方顺序
interface Problem {
  id: string;              // 稳定唯一 ID：`lc-{leetcodeId}-{slug}`，如 lc-1-two-sum
  leetcodeId: number;      // 官方题号（questionFrontendId）
  title: string;           // 官方中文名
  titleEn: string;         // 官方英文名
  slug: string;            // LeetCode titleSlug
  url: string;             // https://leetcode.cn/problems/{slug}/
  categoryId: string;      // 分类 ID
  categoryOrder: number;   // 1..17
  orderInCategory: number; // 分类内顺序，从 1 开始
}
```

- 来源：`https://leetcode.cn/studyplan/top-100-liked/` 的服务端预渲染数据 `studyPlanV2Detail.planSubGroups`；核验日期 2026-12-30；共 **17 分类 / 100 题**。
- 分类 ID（按官方顺序）：`hash, two-pointers, sliding-window, substring, array, matrix, linked-list, binary-tree, graph, backtracking, binary-search, stack, heap, greedy, dynamic-programming, multidimensional-dp, tricks`。
- 分类题量：`3,4,2,3,5,4,14,15,4,8,6,5,3,4,10,5,5`（合计 100）。
- 各分类到 Lucide 图标的映射在 `CategoryCard.vue` 的 `CATEGORY_ICONS`（17 个分类均有对应图标，缺省回退 `Sparkles`）。
- 分类色（`App.vue`，按分类序号循环）：`#FF2E7E, #16C7E8, #14D08A, #FFD028, #FF5A1F, #7A3BFF`。
- 修改题库必须同步维护 `hot100.spec.ts` 中的锚点断言（见 README「题库维护」）。

### 5.2 用户数据（`src/types/user.ts`）

```ts
const USER_DATA_SCHEMA_VERSION = 1
const DEFAULT_TARGET_REPS = 3

interface StudyRecord { id: string; completedAt: string }          // ISO 8601 UTC
interface LongTermNote { content: string; updatedAt: string }      // ISO 8601 UTC
interface AppSettings { targetReps: number }                       // 正整数
interface UserData {
  schemaVersion: number                 // 当前恒为 1
  settings: AppSettings
  records: Record<string, StudyRecord[]>  // problemId -> 记录数组（顺序即显示顺序）
  notes: Record<string, LongTermNote>     // problemId -> 唯一一份笔记
}
```

运行时共享类型 `PrismFacet { key, label, lit }`（`types/ui.ts`）仅用于 Hero 环。

### 5.3 校验规则（`services/validation.ts` → `validateUserDataShape`）

- 根节点必须是普通对象；`schemaVersion` 必须存在、为整数且等于当前版本（1）；`settings.targetReps` 必须为正整数。
- `records`：必须为对象；每个键必须是已存在的题目 ID（100 题集合）；值必须为数组；每条记录必须是对象，`id` 为非空字符串且全局不重复，`completedAt` 为可解析的日期字符串。
- `notes`：必须为对象；键必须是合法题目 ID；值为对象，`content` 为非空字符串（trim 后），`updatedAt` 为可解析的日期字符串。
- 错误信息累积（上限 30 条）。通过后返回**规范化**的新 `UserData`：只保留已知字段、`content` 会 trim、时间统一转为 `toISOString()` UTC 格式；`records` 中某题对应的空数组保留。
- `app`、`exportedAt` 仅在导入校验（`validateBackupPayload`）中检查；LocalStorage 读取不检查这两项。

### 5.4 备份文件结构（导出示例）

```json
{
  "app": "leetcode-hot100-tracker",
  "schemaVersion": 1,
  "exportedAt": "2026-12-30T02:34:48.487Z",
  "settings": { "targetReps": 3 },
  "records": {
    "lc-1-two-sum": [
      { "id": "0b0e…", "completedAt": "2026-12-30T02:15:00.000Z" }
    ]
  },
  "notes": {
    "lc-1-two-sum": { "content": "先查后存…", "updatedAt": "2026-12-30T02:15:30.000Z" }
  }
}
```

## 6. 视觉系统的代码实现

- **令牌**：`src/styles/tokens.css` 定义 `--ink/--ink-2/--ink-3`、`--pearl/--card/--panel/--line`、光谱色 `--pink/#FF2E7E`、`--coral/#FF5A1F`、`--sun/#FFD028`、`--aqua/#16C7E8`、`--green/#14D08A`、`--violet/#7A3BFF`、`--danger/#D9266B`；渐变 `--grad-sunset`、`--grad-lagoon`、`--holo-line`（线性循环光谱）、`--holo`（锥形循环光谱）；`--r-*` 圆角、`--font-display/--font-body`、`--shadow-soft/--shadow-pop`、`--ease-pop/--ease-out`。
- **字体**：`main.ts` 引入 `@fontsource/unbounded/{500,600,700}.css` 与 `@fontsource/noto-sans-sc/{400,500,700,900}.css`；`--font-display` 用 Unbounded（数字/英文展示），`--font-body` 用 Noto Sans SC。
- **百瓣虹彩环**（`PrismRing.vue`）：SVG `viewBox="0 0 400 400"`；100 个 `<rect x=195.8 y=10 width=8.4 height=44 rx=4.2>` 以 `rotate(i*3.6° 200 200)` 排列（环带半径约 146–190）；点亮色由 `prismColorAt(index, total)` 在 6 个锚点（0 粉 `#FF2E7E`、15 橙 `#FF5A1F`、30 黄 `#FFD028`、55 绿 `#14D08A`、75 青 `#16C7E8`、90 紫 `#7A3BFF`、100 回到粉）间做 RGB 线性插值；点亮棱面另渲染一份 `feGaussianBlur stdDeviation=6`、opacity 0.55 的发光副本；环心圆盘 `r=123`（径向渐变填充 + 虹彩描边）。每个棱面含 `<title>` 悬停提示；SVG 有 `role="img"` 与动态 `aria-label`。
- **Hero 氛围**（`HeroPrism.vue`）：极光色斑（多组 radial-gradient）、环后 36s 慢转模糊 conic 光轮（`.iris-halo`）、4 枚四角星芒呼吸闪烁（`twinkle` 3.8s）、环心指标叠层（Unbounded 数字 + 渐变百分比）。
- **分类卡**（`CategoryCard.vue`）：常开展示；顶边 3px 分类色渐变线；序号/图标用 `color-mix(in srgb, var(--hue) 70%, var(--ink))` 压暗；分段进度（`cat-segs`，已完成段日落渐变 + `segIn` 动画）+ `已完成 / 总数`；**分类头没有任何点击行为或折叠功能**。
- **题目行**（`ProblemRow.vue`）：未完成显示分类内序号（Unbounded 11px），完成显示全息通关章（`.seal`，`var(--holo)` conic 背景 + 白色对勾 + `sealIn`）；题目名为 `<a target="_blank" rel="noopener noreferrer">`；章点仅当 `target <= 5` 时展示（`pip.on` 日落渐变，完成后 `.done` 青绿渐变，新增时 `pipIn`）；`+n` 超出提示；记录数/目标文本。
- **展开面板**（`ProblemDetail.vue`）：两栏 `grid-template-columns: minmax(0,4fr) minmax(0,6fr)`（≤1000px 变单列），顶部 3px 虹彩线，背景白→淡紫→淡青渐变；阶段三的占位提示文案已在阶段四接入真实功能后移除。
- **响应式断点**：`1000px`（详情改单列）、`640px`（收紧容器/顶栏间距、隐藏分类分段）、`480px`（隐藏顶栏下拉箭头）。移动端为基本适配，非重点。
- **动效与无障碍**：`style.css` 全局 `@media (prefers-reduced-motion: reduce)` 关闭所有动画/过渡；`:focus-visible` 3px 紫色轮廓；按钮/弹窗/Toast 的过渡令牌见各组件样式。

## 7. 测试与验证

- 测试环境：Vitest（Node 环境）；`src/test/setup.ts` 在无 `localStorage` 的 Node 中注入内存实现（`MemoryStorage`）。
- 测试文件与覆盖（共 7 个文件、49 项）：

| 文件 | 项数 | 覆盖内容 |
| --- | --- | --- |
| `src/data/hot100.spec.ts` | 8 | 来源、17 分类名称与顺序、总数 100、字段与唯一性、URL、分类引用、分类题量与顺序、全局顺序、各分类锚点 |
| `src/utils/progress.spec.ts` | 6 | 记录数统计、完成判定（含超目标）、改目标不改记录、已完成计数、完成率、目标正整数校验 |
| `src/utils/prism.spec.ts` | 3 | 锚点取色、闭环与越界回绕、输出格式 |
| `src/utils/datetime.spec.ts` | 3 | 时间格式化、datetime-local 互转往返、非法输入 |
| `src/stores/tracker.spec.ts` | 13 | 记录增/改/删与回退、完成状态与目标、笔记增改删与隔离、LocalStorage 持久化往返、initUserData 还原、损坏数据不覆盖+提示、写入失败回滚+提示、replaceUserData 完整替换 |
| `src/services/storage.spec.ts` | 5 | 空/读写往返、非法 JSON、结构不合法、写入失败原因分类 |
| `src/services/backup.spec.ts` | 11 | 文件名、导出对象与深拷贝、合法备份摘要、非法 JSON、app 不匹配、版本缺失/不支持、目标非法、未知题目 ID、记录结构、笔记结构、exportedAt 无效 |

- 类型与构建校验：`npm run build` = `vue-tsc --noEmit && vite build`。
- 开发期端到端回归：曾使用无头 Chrome + CDP 脚本完成交互回归（手风琴、目标、记录/笔记 CRUD、持久化刷新、导出下载内容、非法/合法导入、响应式溢出、控制台无报错），该脚本为一次性验证、**未纳入仓库**（见 KNOWN_ISSUES）。

## 8. 常见扩展位置指南

- **改题库数据**：`src/data/hot100.ts` + `src/data/hot100.spec.ts` 锚点。
- **新增/修改用户数据字段**：`types/user.ts`（类型 + `USER_DATA_SCHEMA_VERSION`）→ `services/validation.ts`（校验与规范化）→ `stores/tracker.ts`（读写动作 + 回滚）→ `services/backup.ts` 自动随 `UserData` 导出（确认字段在 `BackupFile` 中）→ 补测试。若 `schemaVersion` 变更，需要新增迁移策略（当前不支持旧版本迁移）。
- **新增 UI 组件**：放 `src/components/`；只通过 `stores/tracker.ts` 读写用户数据、`showToast` 提示；不要直接访问 `localStorage`。
- **改视觉**：优先改 `src/styles/tokens.css`；组件局部样式在各 `.vue` 的 scoped style；设计基线见 `design/UI_DESIGN_PROPOSAL.md`。
- **不要引入**：后端/登录/云同步、计时器/耗时、题目描述/判题、复杂统计/筛选/排序、提醒通知、积分/排行榜等（见 CLAUDE.md 与 PRD「明确不做」；已确认的需求变更见 `docs/DECISIONS.md`）。
