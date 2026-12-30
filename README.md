# kb-designer

**A design skill for knowledge-base dashboards and workbenches — turning "does this look good?" into a process you can measure, repeat and review.**

**把“好不好看”变成一条能测量、能复现、能复核的设计流程。**

<p>
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2E5D50">
  <img alt="Checks: 15" src="https://img.shields.io/badge/checks-15-2C6E8F">
  <img alt="Status: v1.3.20-public" src="https://img.shields.io/badge/status-v1.3.20--public-6B5CA5">
</p>

| Light | Dark |
| --- | --- |
| ![Light preview](docs/preview-light.png) | ![Dark preview](docs/preview-dark.png) |

Demo dashboard with fictional data. Work areas are named by function (知识管理 / 投资理财 / 副业经营 / 资料调研 / 工具研究 / 行业观察 / 生活记录), and both themes keep identical layout geometry.

---

## Why this exists · 为什么做这个

**English.** Most "design skills" for AI agents stop at color swatches, font pairs and inspiration boards. Real dashboard work is harder than picking a palette: it is about making design decisions *legible* — translating a user's vague feeling ("too flat", "too busy", "not premium") into concrete switches, keeping one system coherent across light and dark, and refusing to call a screen "done" without evidence.

`kb-designer` treats design as a **gated process**, not a mood board. It is written for people who build personal knowledge bases, internal tools and data workbenches — where information architecture is already dense and every pixel of hierarchy has to earn its place.

**中文。** 常见的设计类技能大多停在配色、字体和灵感板。真正做知识库看板、工作台这类高密度界面，难的不是选颜色，而是把设计决策说清楚：用户一句“太素了 / 太花了 / 不够高级”，到底该动哪几个变量；浅色和深色怎么做到只换色不换布局；凭什么说这一版可以交付。

这套技能把设计当成一条有闸门的流程，而不是一块灵感板。它是为个人知识库、内部工具和数据工作台写的——在这些场景里，信息本身已经很密，每一个层级都要有存在的理由。

---

## 设计思路 · Design philosophy

### 1. 固定层与变量层分开 · Separate the fixed layer from the variable layer

跨项目不变的是**固定层**：信息层级、首屏预算、4px 栅格、对比度、最小字号、触控尺寸、响应式、无障碍、性能预算、验收与诚实交付。

每个需求重新选的是**变量层**：配色与明暗主题、字体气质、材质与纹理、母题与装饰、密度、圆角与阴影、动效语言、图表风格。

先分清哪些不能动、哪些每次重选，才不会把上一个项目的审美当成通用模板。看板里的新中式、宣纸、祥云只是一次需求的变量取值，不是能力本身。

### 2. 把感觉词翻译成开关 · Feelings become switches

用户不说专业词，所以技能内置一份口令词表：听到“再高级点 / 太素了 / 太花了 / 颜色有点粉 / 看起来累 / 像学生作业”，直接映射到具体动作——换主底色相、加一层材质、收紧字阶、删装饰、降强调色面积。一次只拧 1–3 个开关，先复述“你是说……我来调……”，不把术语题丢回给用户。

### 3. AI 自选审美方向 · The Art Direction Loop

用户不需要懂设计。AI 负责走完六步：

1. **读参考**：至少 3 个标杆，每个只提炼 3 条可执行特征，借方法不抄皮。
2. **写意图卡**：核心任务、视觉主角、次要信息如何退后、密度、表面层次、色彩角色、动效策略、禁止项。
3. **三方向先图后码**：差异明确的 2–3 套方案先给关键屏视觉稿，不在旧 CSS 上打补丁。
4. **独立盲评**：写代码的人不自评；按层级、可读性、克制、一致性、反模板识别度、业务适配打分，接近时按业务适配和可读性选。
5. **冻结再实现**：先定设计 token 与关键屏示例，再改代码，至少两轮“真实截图 vs 参考产品”找茬。
6. **诚实口径**：写清选了什么、淘汰了什么、哪些指标过了、离目标还差什么。

### 4. 先定门槛，先量再改 · Gates before taste

每条设计判断尽量落成可核对的数字：对比度 ≥4.5:1、可见文字最小 10px、圆角角色不超过 5 种、浅深主题几何差为 0、同排面板顶底共线、可点控件高度、LCP/CLS 预算、横向溢出为 0。硬门不过就打回，不靠“我觉得好一点了”。

技能自带 15 个本地脚本，覆盖视觉量测、主题一致性、栅格对齐、母题一致性、无障碍、性能、隐私扫描、PDF 检查、静态前端审查、脱敏导出与视觉回归。

### 5. 母题同源，反模板反水印 · Motifs from the same root

主题不是贴图。先声明母题与动效语汇，背景与装饰至少 3 个同源资产；纹路分层（材质 / 空间 / 点题 / 场景 / 边饰），材质层保持干净，点题层每屏只出现一处且不压内容。禁止用通用点阵、极光扫光、满屏水印冒充主题。

### 6. 执行者不自评 · The builder does not certify the build

写代码/改页面的人不能给自己发“达标”证。要有独立评审批次、多宽度实测数字、真实截图对照。交付里必须写实测值和未做项：自动检查不等于真实读屏器，不等于低端真机，也不等于真实用户测试。达到自定门槛，不等于 Apple 级或大师级。

### 7. 项目设计记忆 · Per-project design memory

风格一旦被拍板，就写进项目的《设计规则_项目名.md》：锁定色板、字体、材质母题、动效、禁止项、用户原话与取舍记录。之后每次开工先读它，和它冲突先问用户；风格要换，先改文件再改页面。

---

## 包含什么 · What's inside

| 内容 | 说明 |
| --- | --- |
| `SKILL.md` | 主技能：开工前调研、风格选项、Art Direction Loop、工作流程、硬门摘要、页面类型边界 |
| `references/` | 11 份参考件：方向手册、口令词表、项目设计规则、12 类页面起手式、图标系统、Token 系统、母题分层、专业交付十二关、交付清单、证据模板、参考库 |
| `scripts/` | 15 个 Node / Python 检查脚本（见下） |
| `demo/index.html` | 脱敏演示工作台：虚构数据、七个职能域、浅色/深色共布局 |
| `docs/preview-light.png` · `docs/preview-dark.png` | 上图两张演示截图（1440×900） |

**Scripts**

- **Dashboard QA** — `visual_audit.mjs`、`excellence_audit.mjs`、`theme_parity.mjs`、`grid_alignment.mjs`、`theme_motif_audit.mjs`、`topbar_consistency.mjs`
- **Accessibility & performance** — `a11y_audit.mjs`（内置 axe-core）、`perf_probe.mjs`
- **HTML / print / PDF** — `frontend_review.py`、`preflight_check.py`、`pdf_gate.py`
- **Privacy & sanitizing** — `privacy_scan.py`、`export_sanitized.py`
- **Process & regression** — `art_direction_check.py`、`screenshot_diff.py`

---

## 快速上手 · Quick start

```bash
# 安装：放进你的 Agent Skills 目录（任选其一）
cp -r kb-designer ~/.agents/skills/kb-designer
cp -r kb-designer ~/.claude/skills/kb-designer

# 1) 看板/工作台：多宽度视觉量测
node scripts/visual_audit.mjs --preview ./demo

# 2) 普通 HTML / 打印件：静态快扫
python3 scripts/frontend_review.py ./demo/index.html

# 3) 对外发送前：先用脱敏导出 + 隐私扫描
python3 scripts/export_sanitized.py ./dashboard.html -o ./demo-public.html
python3 scripts/privacy_scan.py ./demo-public.html
```

触发方式：对话里提到看板/界面“不好看、没高级感、配色不高级、要改布局”，或要求判断一版视觉改动够不够、交付前审核，或直接说 `$kb-designer`。

**Requirements** — Node 18+ for the browser-based dashboard scripts（通过本机 Chrome 的 DevTools 协议取值）; Python 3.9+ for the static/PDF/privacy scripts.

---

## 边界与诚实说明 · Scope & honesty

- 这套技能提供的是流程和闸门，不保证任何屏幕都“好看”，也不把“过了自定门槛”说成 Apple 级或顶级大师级。
- 脚本只量机器可测的子项；美观判断、真实读屏器、低端真机、真实用户测试仍要人做，没做就必须在交付说明里写明。
- 演示页使用虚构数据；`demo/index.html` 可直接在浏览器打开，不需要服务器。

## License

MIT © 2026 bolide110
