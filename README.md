# HOT 100 · 刷题记录

LeetCode 官方 Hot 100 的个人刷题记录本地网页：按官方分类与顺序管理 100 道题，记录每次完成的日期时间（不记录耗时），每题维护一份长期笔记，用「百瓣虹彩环」展示点亮进度，数据保存在本机浏览器并支持 JSON 备份导入导出。

> 纯静态本地应用：无账号、无后端、无数据库、无云同步。
> 当前版本：`v0.1.0`（MVP 已完成，见 `docs/CHANGELOG.md`）。

## 项目文档

| 文档 | 内容 |
| --- | --- |
| `docs/ARCHITECTURE.md` | 当前真实技术架构（技术栈、目录职责、组件关系、业务逻辑、数据模型、存储与导入导出机制、测试） |
| `docs/DECISIONS.md` | 重要技术决策与已确认的需求变更（含与原始 PRD 的差异） |
| `docs/CHANGELOG.md` | 版本变更记录 |
| `docs/KNOWN_ISSUES.md` | 已知问题、限制与技术债务 |
| `CLAUDE.md` | 长期开发规则、文档索引与文档维护机制（给 AI 协作工具使用） |
| `prep/` | 原始 PRD 与 Agent 执行指令（需求基线，保留不改） |
| `design/` | 视觉设计文档（V2「虹彩棱镜」）、HTML 原型与预览图（非运行代码） |

## 环境要求

- Windows + Google Chrome（主要适配）
- Node.js 20.19+ 或 22+（本项目在 Node 22.14 上验证）

## 本地启动

```bash
cd D:\AIProjects\LeetCodeTracker
npm install        # 仅首次需要
npm run dev        # 启动开发服务器
```

然后在 Chrome 打开终端提示的地址：**http://localhost:5173/**。按 `Ctrl+C` 停止。

### 日常使用：一键启动（无需 npm 命令）

部署脚本在 `scripts/`，**零额外依赖**（只用 Node 内置模块），并且固定使用 `http://localhost:5173` 这一地址——与开发服务器同源，已有 LocalStorage 数据直接可见，无需迁移。

- **桌面快捷方式「HOT 100 刷题记录」**（已创建，指向 `scripts\start-tracker.bat`）：双击 → 最小化启动本地静态服务（仅本机 `127.0.0.1` 可访问）并自动打开 Chrome。关闭任务栏中的最小化窗口即停止服务。
- `scripts\start-tracker.bat`：同上；若 `dist/` 不存在会先自动构建。
- `scripts\build-and-start.bat`：以后改了代码，用它重新构建并启动。
- 服务已在运行时再次双击快捷方式，会直接打开浏览器，不会重复启动。
- 换电脑或快捷方式丢失时：右键 `scripts\start-tracker.bat` → 发送到 → 桌面快捷方式即可（可把「运行方式」设为最小化）。

### 其他脚本

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 本地开发服务器 |
| `npm run test` | 运行全部单元测试（Vitest） |
| `npm run build` | 类型检查（vue-tsc）+ 生产构建，产物在 `dist/` |
| `npm run preview` | 本地预览生产构建 |
| `npm run typecheck` | 仅做 TypeScript 类型检查 |

生产构建产物 `dist/` 为纯静态文件（含本地打包字体），可用任意静态文件服务器托管运行。

## 功能一览

- **题库**：内置官方 Hot 100 共 100 道题，17 个官方分类；分类与分类内顺序、题目名称、链接均来自官方学习计划页面（`https://leetcode.cn/studyplan/top-100-liked/`，核验日期 2026-12-30）。题目链接在新标签页打开 LeetCode。
- **全局目标次数**：默认 3 次，可选 3 次 / 5 次 / 自定义正整数；修改目标只重新判定完成状态，不改动或删除任何记录。
- **完成进度**：某题刷题记录数 ≥ 目标次数即「已点亮 / 已完成」；首页只展示「已完成题目 x / 100」与「整体完成率 x%」，并以百瓣虹彩环呈现 100 道题的完成全貌（100 个棱面对应官方题单顺序）。
- **刷题记录**：点「完成一次」自动新增一条记录并写入当前日期时间；可点铅笔修改某条记录的时间或删除单条记录（删除为经用户确认的扩展功能，删除后进度即时重算）。
- **长期笔记**：每题一份，支持新增 / 编辑（直接覆盖，不保留历史）/ 删除（原位二次确认）。
- **浏览交互**：所有分类常开展示（经用户确认，取消分类折叠）；同一分类内手风琴一次只展开一题，展开面板左侧「刷题记录」、右侧「长期笔记」（4 : 6）。
- **持久化**：LocalStorage 自动保存，刷新 / 重开页面数据保留；写入失败会回滚本次操作并弹出明确错误提示。
- **JSON 备份**：可导出 `leetcode-hot100-backup-YYYY-MM-DD.json`；导入前做完整校验（JSON 语法、应用标识、数据版本、字段类型、题目 ID、记录 / 笔记结构），通过后需确认「完整替换当前本地数据」，校验失败或取消时原有数据保持不变；不做合并。

### 明确不做

单题耗时 / 计时器、题目描述与在线做题、每日目标、累计刷题次数指标、复杂统计 / 趋势分析、提醒通知、账号 / 登录 / 后端 / 云同步、复杂筛选排序、积分 / 排行榜 / 成就、笔记 Markdown / 图片 / 历史版本。

## 数据说明

- 用户数据保存在浏览器 LocalStorage 键 `leetcode-hot100-tracker:user-data`，结构含 `schemaVersion: 1`，包含：`settings.targetReps`（全局目标次数）、`records`（`problemId -> 刷题记录[]`，每条含唯一 `id` 与 ISO 时间 `completedAt`）、`notes`（`problemId -> { content, updatedAt }`）。
- 清除浏览器站点数据会删除本地记录，**建议定期使用右上角「数据备份 → 导出备份」**。
- 若本地数据无法解析 / 校验失败，应用不会覆盖原存储（原始内容另存于 `leetcode-hot100-tracker:unreadable-backup` 键）并按空数据启动同时给出提示。
- 备份文件结构：`{ app, schemaVersion, exportedAt, settings, records, notes }`。

## 题库维护

- 静态题库位于 `src/data/hot100.ts`（与用户数据严格分离，只读），类型在 `src/types/bank.ts`。
- 校验测试位于 `src/data/hot100.spec.ts`（总数 100、17 个官方分类名称与顺序、分类题量、分类内顺序、URL 格式、ID 唯一性、各分类锚点断言）。
- 若 LeetCode 官方题单调整，需重新核验后同步更新 `hot100.ts` 与测试中的锚点断言。

## 目录结构（主要）

```
├─ docs/             ARCHITECTURE / DECISIONS / CHANGELOG / KNOWN_ISSUES
├─ public/           favicon.svg
├─ design/           阶段一设计文档、V2 原型与预览图（非运行代码）
├─ prep/             原始 PRD 与执行指令（需求基线）
├─ scripts/          本机部署：serve.mjs（本地静态服务）+ start-tracker.bat / build-and-start.bat（一键启动）
├─ index.html        入口 HTML
├─ vite.config.ts    Vite + Vitest 配置
├─ tsconfig.json     TypeScript 配置
└─ src/
   ├─ main.ts        入口：字体/样式 → initUserData() → mount
   ├─ App.vue        页面组装（Header + Hero + 分类列表 + Toast）
   ├─ style.css      全局基础样式、通用按钮、reduced-motion
   ├─ styles/        tokens.css（设计令牌）
   ├─ data/          hot100.ts（官方静态题库）+ hot100.spec.ts
   ├─ types/         bank.ts（题库）、user.ts（用户数据）、ui.ts
   ├─ utils/         progress.ts（进度判定纯函数）、prism.ts（虹彩取色）、datetime.ts、id.ts（含单测）
   ├─ stores/        tracker.ts（唯一响应式数据源 + 持久化回滚 + 进度计算，含单测）
   ├─ services/      storage.ts（LocalStorage 读写校验）、validation.ts、backup.ts（导入导出，含单测）
   ├─ composables/   useToast.ts
   ├─ components/    AppHeader（目标/备份/导入弹窗）、HeroPrism + PrismRing、CategoryCard、
   │                 ProblemRow、ProblemDetail、BaseToast
   └─ test/          setup.ts（测试环境 localStorage 内存模拟）
```

更详细的职责与数据流说明见 `docs/ARCHITECTURE.md`。

## 测试

`npm run test` 覆盖：题库数据校验、进度计算、光谱取色、时间工具、store 动作与持久化回滚、LocalStorage 读写与错误分类、JSON 备份解析与校验（共 7 个测试文件、49 项测试）。
