# 技术决策记录（DECISIONS）

> 记录项目已做出的重要决策及其原因、影响。新增重要技术决策时请在此追加条目（见 CLAUDE.md 维护机制）。
> 日期均为本地日期；状态：`已采纳` / `已被替换`。

---

## D-001 技术栈：Vue 3 + TypeScript + Vite + 纯 CSS 令牌 + Lucide

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：使用 PRD 建议的 Vue 3 + TS + Vite；不额外引入状态管理库（用模块级 `reactive` store）、不引入 UI 组件库、不引入 SCSS（使用 CSS 自定义属性 + SFC scoped style）；图标用 `lucide-vue-next`。
- **原因**：符合 PRD/CLAUDE 默认技术栈；个人本地小应用，减少依赖和构建复杂度；CSS 变量足以承载整套设计令牌。
- **影响**：`stores/tracker.ts` 是唯一响应式数据源；样式集中在 `tokens.css` 与各组件 scoped style；后续若引入 Pinia 等需同步更新文档。

## D-002 题库来源与静态化：以官方页面预渲染数据为准

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：题库一次性从 `https://leetcode.cn/studyplan/top-100-liked/` 页面服务端预渲染的 `__NEXT_DATA__`（`dehydratedState.queries[0].state.data.studyPlanV2Detail.planSubGroups`）提取，而非 GraphQL 猜测字段或模型记忆；固化为 `src/data/hot100.ts`。题目 ID 方案 `lc-{leetcodeId}-{slug}`；URL 由官方 `titleSlug` 生成 `https://leetcode.cn/problems/{slug}/`；分类使用内部英文短 ID。
- **原因**：PRD 严禁编造题库；GraphQL introspection 被禁用、直接查询被拒；页面内嵌数据即官方学习计划权威数据。核验结果：17 分类、恰好 100 题、slug/题号唯一、无付费题、URL 抽查 200。
- **影响**：运行时零网络请求；官方题单若调整需人工重新核验并同步 `hot100.ts` 与 `hot100.spec.ts` 锚点断言（README 有维护说明）。

## D-003 用户数据模型：schemaVersion + 按题目 ID 索引

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：`UserData = { schemaVersion: 1, settings: { targetReps }, records: Record<problemId, StudyRecord[]>, notes: Record<problemId, LongTermNote> }`；时间为 ISO 8601 UTC 字符串；记录 ID 用 `crypto.randomUUID()`（回退时间戳+随机串）；每题笔记单份。
- **原因**：PRD 要求 schema/version 字段、稳定唯一记录 ID、题库与用户数据分离；按 problemId 索引便于查询与导入校验；UTC ISO 存储与本地时区展示分离，避免时区歧义。
- **影响**：所有校验/导入导出/派生统计围绕该结构；未来新增字段必须同步 `types/user.ts` → `validation.ts` → `tracker.ts` → 测试（见 ARCHITECTURE §8）。

## D-004 视觉方向 V2「虹彩棱镜 Prism Bloom」（替换 V1 集章册）

- **日期**：2026-12-30 · **状态**：已采纳（V1 已废弃）
- **背景**：V1「集章册」方案（紫墨粗描边 + 硬投影 + 印章）用户不认可；用户提供专辑封面 `design/cmm.jpg`，要求提取其视觉语言（高饱和荧光粉/玫红/橙红/亮黄/青蓝/翠绿撞色、光晕/折射/闪光、液态虹彩、放射对称构图）抽象为 Web 设计系统，而不是复制封面。
- **决定**：采用珠光浅底（用户二选一确认）+ 光谱撞色令牌 + 虹彩渐变边/发光 + 居中放射构图的「百瓣虹彩环」（100 棱面按官方顺序，已点亮/未点亮两态）+ 全息通关章；字体 Unbounded + Noto Sans SC 本地打包（用户确认）；展开详情两栏 4:6（刷题记录 : 长期笔记，用户确认）。
- **原因**：保持高辨识度与能量感，同时浅底 + 白卡保证 100 题列表可读性；颜色只作为「光」出现在关键处。
- **影响**：`src/styles/tokens.css` 与各组件样式按此实现；`design/UI_DESIGN_PROPOSAL.md`、`design/prototype.html` 为设计基线；字体带来较大的 CSS/字体分片体积（按 unicode-range 懒加载，见 KNOWN_ISSUES）。

## D-005 取消「刷过未通关」、分类速跳、笔记悬停预览

- **日期**：2026-12-30 · **状态**：已采纳（用户明确要求）
- **决定**：
  - 百瓣虹彩环只有「已点亮（记录数 ≥ 目标）/ 未点亮」两态，不显示部分进度；
  - 不实现分类速跳导航；
  - 不实现笔记悬停预览，题目行仅保留静态笔记图标；
  - 题目行章点仍按记录数展示（`x/目标`），这是题目级信息，不是环的第三种状态。
- **原因**：用户在设计评审中明确要求简化。
- **影响**：PRD 5.6 的悬停预览为可选能力（「可提供」），不实现不构成违约；未来不要当成缺陷补回。

## D-006 分类全部常开、不可折叠（覆盖 PRD 5.5）

- **日期**：2026-12-30 · **状态**：已采纳（用户明确确认，属需求变更）
- **决定**：17 个分类卡始终展示题目列表；分类头只展示信息（无 `role=button`、无折叠箭头、无点击行为）；同时保留 PRD 5.6 的题目级手风琴：**同一分类内一次只展开一道题的详情**（用户复核确认）。
- **原因**：用户在 V2 评审时提出「每个分类的手风琴保持常开」，并经 AskUserQuestion 确认选择「分类不可折叠，全部常开」。
- **影响**：**不要**为「对齐 PRD」而恢复分类折叠；与此相关的样式/状态（`openProblemId` 仅题级）已在 `CategoryCard.vue` 实现并有回归验证。

## D-007 品牌副标去掉「棱镜」二字

- **日期**：2026-12-30 · **状态**：已采纳（用户明确要求）
- **决定**：顶栏品牌副标为「刷题记录」（原「棱镜刷题记录」）；页面 `<title>` 同步为「HOT 100 · 刷题记录」。
- **影响**：`AppHeader.vue`、`index.html`；Hero 内 kicker「LeetCode 热题 100 · 棱镜式刷题记录」属于视觉文案，保留。

## D-008 新增「删除单条刷题记录」（MVP 边界扩展）

- **日期**：2026-12-30 · **状态**：已采纳（经用户确认扩展原 MVP）
- **背景**：PRD 5.2 / CLAUDE.md 原边界为「不提供删除单条刷题记录（如认为必要，先说明并征得确认）」。用户反馈期望可删除误点记录，经 AskUserQuestion 确认新增。
- **决定**：在记录编辑态增加删除入口：铅笔 → `datetime-local` + `✓ 保存` / `🗑 删除` / `✕ 取消编辑`；点删除需原位二次确认「删除这条记录？[取消] [删除]」；删除后由真实记录重算完成状态（可从已完成退回未完成）；`deleteRecord` 删空时清理该题键。
- **影响**：`stores/tracker.ts`、`ProblemDetail.vue`、`tracker.spec.ts`；PRD 其余「明确不做」边界不受影响；无撤销（undo）与批量删除。

## D-009 持久化架构：服务层集中 + store 快照回滚 + 不静默失败

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：
  - `services/storage.ts` 独占 LocalStorage 读写；`services/validation.ts` 统一校验（存储在读取与导入共用）；组件不得直接访问 LocalStorage。
  - 每个写操作由 store 执行「快照 → 修改 → 保存 → 失败回滚」；保存失败弹出**不自动消失**的错误 Toast（`duration=0`）并返回失败；成功提示仅在成功后发出。
  - 读取/解析/校验失败时不覆盖主键原存储；把无法解析的原始字符串保存在 `…:unreadable-backup` 键（只写首次），按空数据启动并提示。
  - 错误原因分类：`QuotaExceededError`/`NS_ERROR_DOM_QUOTA_REACHED` → 空间不足；其它 → 存储不可用。
- **原因**：PRD 要求写入失败必须清晰提示不得静默；集中封装避免组件散落。
- **影响**：组件调用 store 动作用返回值判断是否成功；`addRecord`/`saveNote` 返回 `null`，其余返回 `false` 表示失败。

## D-010 JSON 导入策略：严格校验 + 完整替换不合并 + 应用标识

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：
  - 导出文件包含 `app: 'leetcode-hot100-tracker'`、`schemaVersion`、`exportedAt`、`settings`、`records`、`notes`；文件名 `leetcode-hot100-backup-YYYY-MM-DD.json`（本地日期）。
  - 导入顺序校验：JSON 语法 → `app` 匹配 → `exportedAt`（可选，存在则需有效）→ `schemaVersion === 1` → `settings.targetReps` 正整数 → 记录/笔记的题目 ID 必须存在 → 记录结构（对象、非空唯一 id、有效时间）→ 笔记结构（非空内容、有效时间）。
  - 校验通过后弹确认弹窗（摘要 + 覆盖警示，初始焦点在「取消，保留当前数据」）；确认后 `replaceUserData` **完整替换**（不合并），存储失败回滚；成功后 `bumpUiEpoch()` 重挂载 `<main>` 以重置界面本地状态。
  - 校验失败弹窗最多展示 6 条原因（其余折叠计数），明示「原有数据未受影响」。
  - 校验通过的数据会被**规范化**（仅保留已知字段、`content` trim、时间转 ISO UTC），未知顶层字段被忽略。
- **原因**：PRD 6.3 的校验/确认/不破坏原数据/完整替换要求；`app` 标识防止误导入无关 JSON。
- **影响**：`services/validation.ts`、`services/backup.ts`、`AppHeader.vue`、相关单测（`backup.spec.ts`、`storage.spec.ts`）。

## D-011 自定义大目标次数隐藏章点

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：题目行章点仅在 `targetReps <= 5` 时渲染；更大目标只显示 `reps/target` 与 `+n` 标签。
- **原因**：目标是任意正整数，章点按目标数量平铺会在 target 很大时撑爆行宽。
- **影响**：`ProblemRow.vue`（`v-if="target <= 5"`、`.p-extra-solo`）。

## D-012 键盘与弹窗焦点细节

- **日期**：2026-12-30（阶段六打磨） · **状态**：已采纳
- **决定**：
  - 题目行 `onKeydown` 仅在 `e.target === e.currentTarget` 时响应 Enter/Space，保证焦点在题目链接上时保留链接原生行为。
  - 导入确认/校验失败弹窗打开后 `nextTick` 聚焦安全按钮（「取消，保留当前数据」/「知道了」）；Esc 与点击遮罩关闭。
  - 时间编辑行紫色焦点框改为内描边（`border-color: violet` + `inset box-shadow`），避免被 `.records` 的 `overflow-y: auto` 裁切。
  - 笔记删除确认按钮顺序保持 `[取消] [删除]`，删除按钮停在原「删除」位置并改为玫红实心，避免二次确认误点「取消」。
- **影响**：`ProblemRow.vue`、`AppHeader.vue`、`ProblemDetail.vue`。

## D-013 测试策略：纯函数 + store + services 单测，配合开发期 CDP 回归

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：Vitest（Node 环境）+ `src/test/setup.ts` 内存 localStorage；单测覆盖题库校验、进度计算、光谱取色、时间工具、store 动作与持久化回滚、storage、backup 校验（49 项）。端到端交互回归在开发阶段用无头 Chrome + CDP 临时脚本执行（不提交仓库）。
- **原因**：核心风险集中在数据规则与导入导出校验；保持测试轻量无浏览器依赖；E2E 依赖本机 Chrome 路径不适合入库执行。
- **影响**：新增业务规则必须补对应单测；如需长期 E2E 自动化，需要另行引入 Playwright 等工具（当前未引入，见 KNOWN_ISSUES）。

## D-014 视觉令牌与组件样式组织

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：设计令牌集中在 `src/styles/tokens.css`；全局仅保留字体/重置/`.grad-text`/通用 `.btn` 家族/`prefers-reduced-motion`；其余样式写在组件 `<style scoped>`；虹彩渐变边用 `background: linear-gradient(...) padding-box, var(--holo-line) border-box` 技巧；分类色用 `--hue` + `color-mix()`（依赖 Chrome 111+）。
- **影响**：`color-mix` 在旧版 Chrome 不生效（主要适配 Windows Chrome 当前版本，可接受）；字体与字体分片体积见 KNOWN_ISSUES。

## D-015 不引入后端/云同步，LocalStorage 为唯一存储

- **日期**：2026-12-30 · **状态**：已采纳
- **决定**：遵循 PRD，无账号/登录/后端/数据库/云同步；本地数据仅存 LocalStorage，JSON 导出/导入作为备份与迁移手段。
- **影响**：数据只存在当前浏览器配置中，清除站点数据会丢失；README / KNOWN_ISSUES 已提示用户定期导出备份；未来若做云同步属于新需求，需用户确认。
