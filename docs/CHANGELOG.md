# 变更记录（CHANGELOG）

> 记录已实际交付的功能与修复。每次完成功能开发后在此追加（见 CLAUDE.md 维护机制）。
> 格式参考 Keep a Changelog；日期为本地日期（YYYY-MM-DD）。

## [Unreleased]

### Added（新增）

- 本机部署（免 npm 命令，方案 A1）：`scripts/serve.mjs`（零依赖 Node 静态服务器，服务 `dist/`，仅绑定 `127.0.0.1`，端口固定 5173 以保持 LocalStorage 来源不变，`--open` 自动打开 Chrome，重复启动时直接打开浏览器）、`scripts/start-tracker.bat`（dist 缺失时先构建）、`scripts/build-and-start.bat`（重新构建并启动）、`scripts/tracker.ico`。
- Windows 桌面快捷方式「HOT 100 刷题记录」（指向 `start-tracker.bat`，最小化启动，使用 `tracker.ico` 图标）。

## [0.1.0] - 2026-12-30

首个 MVP 版本。按阶段一至阶段六完成：方案设计 → 初始化与题库 → 首页与浏览 → 记录与笔记 → 持久化与备份 → 视觉打磨与测试。

### Added（新增）

**工程与基础设施**
- Vue 3 + TypeScript + Vite 工程（`package.json`、`vite.config.ts`、`tsconfig.json`、`index.html`、`public/favicon.svg`）。
- 设计令牌 `src/styles/tokens.css`（V2「虹彩棱镜」配色、渐变、圆角、字体、阴影、缓动）；本地打包字体 Unbounded + Noto Sans SC（`@fontsource`）。
- 测试环境：Vitest + `src/test/setup.ts`（内存 localStorage）；7 个测试文件共 49 项测试。
- 文档体系：`README.md`、`CLAUDE.md`、`docs/ARCHITECTURE.md`、`docs/DECISIONS.md`、`docs/CHANGELOG.md`、`docs/KNOWN_ISSUES.md`。

**题库**
- 官方 Hot 100 静态题库 `src/data/hot100.ts`：17 个官方分类、100 道题，分类/分类内顺序、中文名、slug、URL 均来自官方学习计划页面（核验日期 2026-12-30）。
- 题库校验测试 `src/data/hot100.spec.ts`（数量、顺序、唯一性、URL 格式、分类题量、各分类锚点断言）。

**首页与浏览**
- 顶栏（sticky）：品牌标与渐变字 Logo、全局目标次数 popover（3 次 / 5 次 / 自定义正整数，含校验与 Toast 反馈）、数据备份菜单。
- Hero 百瓣虹彩环（`HeroPrism.vue` + `PrismRing.vue`）：100 个棱面按官方题单顺序，点亮棱面沿光谱取色并发光；环心展示「已完成题目 x / 100」与「整体完成率 x%」两个核心指标；极光背景、模糊光轮、四角星芒、加载点亮动画。
- 分类卡（`CategoryCard.vue`）：全部常开展示（不可折叠，用户确认），分类色顶边/序号/图标（Lucide 17 个映射）、分段进度与 `已完成 / 题数`。
- 题目行（`ProblemRow.vue`）：序号或全息通关章、题目名新标签页跳转 LeetCode、笔记图标、章点（目标 ≤5 时展示）、`x/目标`、`+n` 溢出、展开箭头；支持 Enter/Space 键盘展开（焦点在链接上时保留链接行为）。
- 手风琴详情（`ProblemDetail.vue`）：同一分类内一次只展开一题，两栏 4:6（刷题记录 : 长期笔记），顶部虹彩细线。

**刷题记录与长期笔记**
- 「完成一次」：自动写入当前日期时间（ISO UTC）、唯一 ID；新记录高亮、章点点亮、Toast 反馈；达成目标触发通关反馈（全息通关章盖入、本行闪光、章点转青绿、Hero 棱面点亮、分类分段点亮、Toast「已点亮一瓣…」）。
- 记录时间编辑：铅笔 → 原位 `datetime-local` + 保存/取消（Enter 保存）；只更新对应记录；非法时间提示且不改数据。
- 删除单条刷题记录（经用户确认的 MVP 边界扩展）：编辑态内删除按钮 → 原位二次确认「删除这条记录？[取消] [删除]」→ 删除后按真实记录重算完成状态（可从已完成退回未完成）。
- 长期笔记：新增 / 编辑（直接覆盖无历史）/ 删除（原位二次确认）；每题一份；笔记图标随状态显示。
- 目标次数修改只重新判定完成状态，不修改或删除任何记录。
- 进度计算纯函数 `utils/progress.ts`：完成判定（记录数 ≥ 目标）、已完成题目数、完成率（整数百分比）、目标正整数校验。

**持久化与备份**
- LocalStorage 持久化（键 `leetcode-hot100-tracker:user-data`，含 `schemaVersion: 1`）：启动恢复、每次写操作自动保存。
- 写入失败：回滚本次操作 + 不自动消失的错误 Toast（不静默成功）。
- 本地数据损坏：不覆盖原存储，原始内容另存 `leetcode-hot100-tracker:unreadable-backup`，按空数据启动并提示。
- JSON 导出：`leetcode-hot100-backup-YYYY-MM-DD.json`（含 app 标识、schemaVersion、exportedAt、目标次数、记录、笔记），浏览器下载 + Toast。
- JSON 导入：完整校验（JSON 语法 / app / 版本 / 字段类型 / 题目 ID / 记录与笔记结构）→ 失败弹窗逐条说明原因且原数据不变 → 通过后确认弹窗（摘要 + 覆盖警示）→ 完整替换（不合并）并刷新界面；取消或 Esc 不改数据。

**测试**
- 新增单测：`progress.spec.ts`、`prism.spec.ts`、`datetime.spec.ts`、`tracker.spec.ts`、`storage.spec.ts`、`backup.spec.ts`。

### Changed（变更）

- 视觉方向由 V1「集章册」改为 V2「虹彩棱镜」（基于 `design/cmm.jpg` 提取的视觉语言，用户确认）。
- 分类列表由「可折叠/展开」改为**全部常开不可折叠**（用户确认，覆盖 PRD 5.5）。
- 展开详情两栏比例由 1.05:1 调整为 **4:6**（刷题记录 : 长期笔记，用户确认）。
- 顶栏品牌副标由「棱镜刷题记录」改为「刷题记录」（用户要求）；页面 `<title>` 同步。
- 移除设计中的「刷过未通关」状态、分类速跳、笔记悬停预览（用户要求）。

### Fixed（修复）

- 记录编辑态外框被记录列表容器（`overflow-y: auto`）裁切 → 改为内描边。
- 笔记删除确认态按钮顺序导致二次点击落到「取消」→ 调整为 `[取消] [删除]`，删除按钮保持原位并改为玫红实心。
- 焦点在题目链接上按 Enter/空格会误触手风琴 → 仅当焦点在题目行本身时响应。
- 自定义目标次数大于 5 时章点撑爆题目行 → 目标 >5 时隐藏章点。
- 移动端顶栏按钮换行挤压 → 窄屏收紧字号/间距并隐藏下拉箭头，420px 宽无横向溢出。
- 导入弹窗打开时焦点不明确 → 初始聚焦安全按钮（取消 / 知道了）。

### Notes（说明）

- 与原始 PRD 的差异均为用户明确确认的需求变更，详见 `docs/DECISIONS.md`（D-005、D-006、D-007、D-008）。
- 已知限制与技术债务见 `docs/KNOWN_ISSUES.md`。
