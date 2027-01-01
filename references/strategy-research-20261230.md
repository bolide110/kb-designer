# 缺口策略研究（2026-12-30）

> 用途：给十六边形里原来只有 2 分的 C7 图标/素材、C10 无障碍、C11 性能跨端、C13 参考研究补外部方法，并给 C4/C6/C8/C9/C12/C15 补可审计子项。只收可执行做法，不抄皮。

## 1. 图标系统（C7）

来源：
- Lucide Design Principles — https://lucide.dev/contribute/icons/design-principles
- Material Symbols 设计规范 — https://m3.material.io/styles/icons/designing-icons
- Icon Design Principles — https://lucky.graphics/learn/icon-design-principles-modern-interfaces/

可执行规则：
- 24×24 画布、至少 1px 安全边、统一描边、统一端点/圆角；同一屏不混面性/线性。
- 常用显示尺寸 16/20/24；小图标要单独检查，不直接任意缩放。
- 含义图标配文字标签；纯图标按钮必须有可访问名称；图标与底色对比 ≥3:1。
- 本看板落地：统一 24 网格 + 1.6 描边 + 16 显示；写进 `icon-system.md`，`excellence_audit.mjs` 的 C7 四项卡住网格/描边/名称/emoji。

## 2. 无障碍与模态（C10）

来源：
- WCAG 2.2 AA 指南与 dialog 清单 — https://www.infodivelabs.com/blog/web-accessibility-guide
- Accessible Modal Dialog — https://accessibility.build/guides/accessible-dialog
- Evinced Dialog — https://knowledge.evinced.com/web/ui-patterns/dialog
- Chrome Modern Web Guidance 无障碍 — https://developer.chrome.google.cn/docs/modern-web-guidance/guides/accessibility/accessibility?hl=zh_cn

可执行规则：
- 模态五件事：打开时焦点移入；关闭时回到触发按钮；Tab 不跑出；Esc 可关；背景不可交互（原生 `<dialog>` 或 `aria-modal + inert`）。
- 每个可见控件有可访问名称；标题层级不跳级；有 main/nav 地标；状态变化用 `aria-live`；焦点环 2px 且不被粘性头尾遮住。
- 验收动作：键盘 Enter/Space 打开任务/持仓行 → 焦点进关闭键 → Tab 循环 → Esc 关闭回原位置；对应 `/tmp/v15_detail_test.mjs` 9 项与 `excellence_audit.mjs` C10 静态项。
- 仍待补：真实读屏器抽查（VoiceOver/NVDA）列入下一轮，不用脚本通过冒充全部无障碍达标。

## 3. 性能与跨端（C11）

来源：
- web.dev 提高 Core Web Vitals — https://web.developers.google.cn/articles/top-cwv?hl=zh-cn
- Vercel Core Web Vitals 指南 — https://vercel.com/kb/guide/how-to-improve-core-web-vitals
- Core Web Vitals Checklist — https://www.corewebvitals.io/core-web-vitals/ultimate-checklist

可执行预算（本知识库本地单页看板）：
- LCP ≤ 2500ms、CLS ≤ 0.1、INP 目标 ≤ 200ms；主题切换增量 CLS ≤ 0.01。
- 单页初始传输 ≤ 600KB；首屏 DOM 节点 ≤ 1500；单次长任务 ≤ 200ms；避免对 width/height/top/left 做关键帧动画。
- 实测 v15：LCP 236ms、CLS 0、主题切换 CLS 0、DOM 717、最长长任务 73ms、传输 222KB。
- 验收脚本：`excellence_audit.mjs` C11 六项；后续改动不得把预算顶穿。

## 4. 动效节奏（C8）

来源：
- Material Design 3 Easing & duration — https://m3.material.io/styles/motion/easing-and-duration
- Material 3 Motion specs — https://m3.material.io/styles/motion/overview/specs

可执行规则：
- 交互反馈 120–200ms；入场 250–400ms、退场 200ms 左右；大面积/签名动效可到 400–800ms；同屏只保留 1 个强签名动效，其余低频、低对比。
- 只动 transform / opacity / 不引起重排的属性；禁止 `transition: all`；`prefers-reduced-motion` 全停。
- 动效语汇必须和母题同源（本看板：墨晕/笔锋/云气/竹影/印章），并用 `theme_motif_audit.mjs` + `excellence_audit.mjs` C8 五项核验。

## 5. Token 体系（C9）

来源：
- W3C Design Tokens Format Module 2025.10 — https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/
- 三层 token 命名 — https://adamarant.com/en/blog/design-token-naming-conventions-a-3-tier-system-that-scales
- 语义 token 架构 — https://jubayer910.hashnode.dev/design-tokens-in-2026-from-figma-variables-to-code

可执行规则：primitive 只给值，semantic 描述用途，component 只给单组件例外；主题切换只换 semantic；组件 CSS 不写裸 hex。落地见 `token-system.md`，`excellence_audit.mjs` C9 两项检查 24 个语义 token 双主题齐全、核心 5 个双值不同。

## 6. 视觉回归与评审（C12/C15）

来源：
- 设计稿视觉回归验收 — https://pixso.cn/designskills/design-visual-regression-qa/
- Visual Regression Testing — https://www.qawolf.com/blog/visual-regression-testing
- Staging vs 生产截图对比 — https://merge.rocks/blog/visual-regression-testing

可执行规则：
- 基线要带视口、主题、数据快照、浏览器/字体环境；同一状态才比较，基线本身必须先人工评审。
- 每次改动保存基线/当前/差异三张图；差异超阈值判红；有意改动先评审再接受新基线。本看板默认阈值 0.2%：v15 同版重截因持续动效噪声约 0.04%，只改强调色约 0.64%，1% 会漏掉后者。
- 本知识库落地：`scripts/screenshot_diff.py <baseline> <current> --out diff.png`（默认阈值 0.002，可 `--threshold` 覆盖）；预览与桌面同源 HTML 时，文件 sha 相同可作为最强还原证据，仍要跑桌面实时链路。

## 7. 研究纪律（C13）

每轮审美升级在 01 参考拆解卡里至少写 3 个标杆、每个 3 条可执行特征和“不抄什么”（本库自定基线）；新发现先记观察项，经项目选择后才写进本知识库 rubric。来源只存链接与拆解，不存未授权截图。