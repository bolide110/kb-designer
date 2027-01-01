# 设计参考库（Reference Library）

> 2026-12-30｜kb-designer v1.1.3｜目的：把“感觉高级”换成可借用的方法。每次审美升级至少从这里取 3 个标杆写拆解卡，不得只凭印象。

## 1. 原则与规范

| 标杆 | 借什么 | 不借什么 | 来源 |
|---|---|---|---|
| Apple HIG · Layout | 视觉层次按阅读顺序排；对齐传达关联；负空间/容器表达分组；渐进披露；控件与内容要区分 | 不把 HIG 控件样式直接搬成网页皮肤 | https://developer.apple.com/design/human-interface-guidelines/layout |
| Dieter Rams 十原则 | 少而有用；让产品可理解；不抢戏；诚实；细节彻底 | 不把“少”误解成空白；看板不能牺牲信息量 | https://rams-foundation.org/foundation/design-comprehension/theses/ |
| Refactoring UI | 层级先于配色；间距靠节奏；用约束系统限制字体/颜色数量；阴影用来表达层 | 不套用其营销页作品集模板 | https://www.refactoringui.com/ |
| WCAG 2.2 AA | 焦点可见、键盘可达、颜色不是唯一信号、触控目标 ≥24（主控 44）、320px 重排、文字对比 4.5:1 | 不把 AAA 全部当必须项 | https://w3c.github.io/wcag/guidelines/22/ ; https://www.infodivelabs.com/blog/web-accessibility-guide |

## 2. 工具型界面标杆

| 标杆 | 借什么 | 不借什么 | 用途 |
|---|---|---|---|
| Linear | 高密度但安静；弱分隔线；小圆角控件家族；单一冷色强调；键盘优先 | 不抄其渐变光效 | 深色工作台、任务列表 |
| Raycast | 命令面板式顶栏；紧凑状态条；深色表面层级清楚 | 不把全部内容塞进弹窗 | 状态块、快捷入口 |
| Stripe Dashboard | 数字与标签成组；表格对齐；状态用颜色+文字双编码；空态温和 | 不抄大面积品牌渐变 | 资产区、明细、指标 |
| Vercel Dashboard | 黑白灰基线、发丝边、清晰状态点、紧凑列表 | 不抄其极简到信息不足的首页 | 状态块、深色主题 |

## 3. 外部开源技能（已实读，不替代本知识库 rubric）

- Taste Skill 2.6：dashboard 档位=高密度/低动效/强层级；从任务里开始；答案与证据同卡；三旋钮；禁装饰横线/假角标/三卡并排等。https://raw.githubusercontent.com/leonxlnx/taste-skill/main/skills/taste-skill/SKILL.md
- Vercel Web Interface Guidelines：focus-visible、aria-label、semantic button、触控、reduced-motion、tabular-nums、color-scheme。https://raw.githubusercontent.com/vercel-labs/agent-skills/main/skills/web-design-guidelines/references/command.md

## 4. 素材与图标纪律（补 C7）

- 仓库不存第三方产品截图；参考只存链接与拆解卡，避免版权与污染自有资产。
- 图标只选一套线性/面性风格，同一屏不混用；优先 SVG inline，不拿 emoji 当功能图标。
- 页面主视觉只允许用自有截图、自有图表或明确授权素材；无素材时用排版/数据本身建立层级，不硬塞插画。
- 插画仅用于空态/引导，且不与任务卡抢主次。

## 5. 2026-12-30 外部策略补齐（C7/C9/C10/C11/C13）

| 主题 | 借什么 | 落点 | 来源 |
|---|---|---|---|
| 图标系统 | 24 网格、1px 安全边、统一描边、图标按钮可访问名称、图标对比 ≥3:1 | `icon-system.md`；excellence_audit C7 | https://lucide.dev/contribute/icons/design-principles ; https://m3.material.io/styles/icons/designing-icons ; https://lucky.graphics/learn/icon-design-principles-modern-interfaces/ |
| 无障碍与模态 | 焦点移入/限制/恢复、Esc 关闭、背景 inert、地标/标题/名称/aria-live | playbook 第二十节；excellence_audit C10；v15 细节测试 | https://accessibility.build/guides/accessible-dialog ; https://knowledge.evinced.com/web/ui-patterns/dialog ; https://developer.chrome.google.cn/docs/modern-web-guidance/guides/accessibility/accessibility?hl=zh_cn |
| 性能跨端 | LCP≤2.5s、INP≤200ms、CLS≤0.1；不动布局属性；减少第三方脚本；显式尺寸 | 性能预算；excellence_audit C11 | https://web.developers.google.cn/articles/top-cwv?hl=zh-cn ; https://vercel.com/kb/guide/how-to-improve-core-web-vitals ; https://www.corewebvitals.io/core-web-vitals/ultimate-checklist |
| 动效节奏 | 交互 120–200ms、入场 250–400ms、退场 200ms、签名 400–800ms；只动 transform/opacity | playbook 第二十节；excellence_audit C8 | https://m3.material.io/styles/motion/easing-and-duration ; https://m3.material.io/styles/motion/overview/specs |
| Token 三层 | primitive→semantic→component；主题只换 semantic；组件不写裸 hex | `token-system.md`；excellence_audit C9 | https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/ ; https://adamarant.com/en/blog/design-token-naming-conventions-a-3-tier-system-that-scales ; https://jubayer910.hashnode.dev/design-tokens-in-2026-from-figma-variables-to-code |
| 视觉回归 | 基线记录环境/视口/主题/数据快照；同环境对比；人工确认再接受新基线 | `scripts/screenshot_diff.py`；C12/C15 | https://pixso.cn/designskills/design-visual-regression-qa/ ; https://www.qawolf.com/blog/visual-regression-testing ; https://www.browserstack.com/percy/visual-regression-testing |

完整拆解与可执行规则：`strategy-research-20261230.md`。
