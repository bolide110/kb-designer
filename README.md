<p align="center">
  <img src="docs/logo.svg" width="104" height="104" alt="KB-Designer logo">
</p>

<h1 align="center">KB-Designer</h1>

<p align="center">
  <b>给 AI 用的知识库看板设计技能：有方法，有门槛，能验收。</b><br>
  A design skill for knowledge-base dashboards and workbenches: a method, measurable gates, and a verifiable handoff.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2E5D50"></a>
  <img alt="Checks: 20" src="https://img.shields.io/badge/checks-20-2C6E8F">
  <img alt="Status: v1.4.1-public" src="https://img.shields.io/badge/status-v1.4.1--public-6B5CA5">
  <a href="https://github.com/bolide110/kb-designer/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/bolide110/kb-designer?color=A66A22"></a>
  <a href="https://github.com/bolide110/kb-designer/forks"><img alt="Forks" src="https://img.shields.io/github/forks/bolide110/kb-designer?color=6E6A2F"></a>
</p>

<p align="center">
  <a href="https://bolide110.github.io/kb-designer/"><b>▶ 在线演示 · Live demo</b></a>
</p>

| Light | Dark |
| --- | --- |
| ![Light preview](docs/preview-light-v1519.jpg) | ![Dark preview](docs/preview-dark-v1519.jpg) |

Demo dashboard with fictional data. Work areas are named by function (知识管理 / 投资理财 / 副业经营 / 资料调研 / 工具研究 / 行业观察 / 生活记录), and both themes keep identical layout geometry.

---

## Why this exists · 为什么做这个

**English.** Most design skills written for AI agents stop at color swatches, font pairings and inspiration boards. That is the easy half of design. The hard half is making decisions legible: translating a vague reaction ("too flat", "too busy", "not premium") into a small set of concrete variables, keeping one visual system coherent across light and dark themes, and refusing to call a screen finished without evidence.

`kb-designer` is built around that hard half. It encodes a working method for high-density personal knowledge bases, internal tools and data workbenches — products where information architecture is already dense and every pixel of hierarchy has to earn its place. The method is simple to state: research before code, directions before pixels, gates before taste, measurement before sign-off.

**中文。** 市面上给 AI 用的设计技能，大多停在配色表、字体搭配和灵感板。这些只是设计里容易的那一半。难的那一半是把设计决策说清楚：用户一句“太素了 / 太花了 / 不够高级”，到底该动哪几个变量；浅色和深色主题怎样只换颜色、不换布局；以及凭什么说这一版可以交付。

`kb-designer` 就是围绕这难的一半做的。它把高密度个人知识库、内部工具和数据工作台的设计方法写成了一套可执行的流程——这类产品的信息本来就很密，每一个视觉层级都得有存在的理由。方法说起来只有四句话：先调研再动手，先方向再像素，先门槛再口味，先实测再放行。

---

## 设计思路 · Design philosophy

### 01 · Separate the fixed from the variable · 固定层与变量层分离

**English.** Every design task carries two kinds of decisions, and mixing them is why dashboards ship wearing the previous project's skin. The **fixed layer** does not change between projects: information hierarchy, first-screen budget, 4px grid, contrast, minimum type size, touch targets, responsive behavior, accessibility, performance budgets, and honest delivery. The **variable layer** is re-chosen for every brief: palette and theme, type voice, material and texture, motif and ornament, density, radius and elevation, motion vocabulary, chart style. Decide which is which before touching anything; a style from one project is a data point, never a template.

**中文。** 每个设计需求里都有两类决定，把它们混在一起，看板就会穿上上一个项目的皮。**固定层**跨项目不变：信息层级、首屏预算、4px 栅格、对比度、最小字号、触控尺寸、响应式、无障碍、性能预算和诚实交付。**变量层**每个需求重新选：配色与明暗主题、字体气质、材质与纹理、母题与装饰、密度、圆角与阴影、动效语言、图表风格。动手前先分清哪些不能动、哪些每次重选；上一个项目的风格只是一次取值，永远不是模板。

### 02 · Turn feeling into switches · 把感觉词翻译成开关

**English.** Users do not speak in design tokens, and they should not have to. A built-in command vocabulary maps everyday reactions — "too flat", "too busy", "slightly pink", "tiring to read", "looks like a student project" — to a bounded set of switches: shift the base hue, add a material layer, tighten the type scale, remove ornament, cut the accent area. The agent restates what it heard ("you mean…, I'll adjust…"), flips one to three switches, and reports exactly what moved. Professional jargon is translated into plain language, never handed back as a question.

**中文。** 用户不说设计术语，也不该被迫说。技能内置一份口令词表，把日常评价——“太素了”“太花了”“颜色有点粉”“看着累”“像学生作业”——映射到有限的几个开关：换主底色相、加一层材质、收紧字阶、删装饰、压小强调色面积。改之前先复述“你是说……我来调……”，一次最多拧 1–3 个开关，改完报清动了哪几处。专业术语由 AI 翻译成人话，不把选择题丢回给用户。

### 03 · The Art Direction Loop · AI 自选审美方向

**English.** Good taste is not delegated to the user; it is decomposed into six repeatable moves. (1) **Reference teardown** — at least three benchmarks, three executable traits each; borrow method, not skin. (2) **Intent card** — core task, single visual protagonist, how secondary information recedes, density, surface layering, color roles, motion policy, explicit prohibitions. (3) **Three directions, sketches before code** — distinct options shown as key-screen visuals, never patched onto old CSS. (4) **Blind review** — the person who writes the code does not score it; candidates are rated on hierarchy, readability, restraint, consistency, anti-template character and domain fit, with ties broken by fit and readability rather than flash. (5) **Freeze, then implement** — design tokens and a key screen first, then follow the P1–P8 production procedure: grayscale skeleton, measure the big blocks, change one variable class per pass, refine element by element, lock references, clear content, apply color in four batches, then verify interaction and narrow states. (6) **Honest record** — what was chosen, what was rejected, which metrics passed, what is still missing.

**中文。** 好品味不该甩给用户，而该拆成六个能重复的动作。① **读参考**：至少找三个标杆，每个只提炼三条可执行特征，借方法不抄皮。② **写意图卡**：核心任务、唯一的视觉主角、次要信息如何退后、密度、表面层次、色彩角色、动效策略、明确禁止项。③ **先图后码出三方向**：差异清楚的方案先给关键屏视觉稿，不在旧 CSS 上打补丁。④ **独立盲评**：写代码的人不自评；按层级、可读性、克制、一致性、反模板识别度、业务适配六项打分，分数接近时按业务适配和可读性选，不按花哨程度选。⑤ **冻结再实现**：先定设计 token 和关键屏示例，再按 P1–P8 工序推进——灰度骨架、大块量测、一次只改一类变量、逐元素加密、角标锁定、内容退场、四批上色、交互与窄态验收。⑥ **诚实记录**：选了哪个、淘汰了哪两个、哪些指标过了、离目标还差什么，都写清楚。

### 04 · Gates before taste · 先定门槛，先量再改

**English.** A design claim that cannot be checked is an opinion. We turn as many decisions as possible into numbers: contrast ≥ 4.5:1, 10px minimum visible type, no more than five radius roles, zero geometry drift between themes, shared baselines across panels in a row, minimum control heights, LCP and CLS budgets, zero horizontal overflow. When a hard gate fails, the build goes back — it is not waved through with "this looks better now". Twenty local scripts cover visual audit, theme parity, grid alignment, layout rhythm, axis lines, color budget, stage diff, motif consistency, accessibility with axe-core, performance probing, privacy scanning, PDF checks, static frontend review, sanitized export and visual regression — and `sixpack.sh` runs the core dashboard checks in one command instead of relying on memory.

**中文。** 一条没法核对的“设计判断”就只是个人意见。能落成数字的坚决落成数字：对比度 ≥4.5:1、可见文字最小 10px、圆角角色不超过 5 种、浅深主题几何差为 0、同排面板顶底共线、控件最小高度、LCP/CLS 预算、横向溢出为 0。硬门没过就打回，不拿“我觉得顺眼多了”放行。20 个本地脚本覆盖视觉量测、主题一致性、栅格对齐、布局节奏、轴线、色预算、灰度/成稿结构差、母题一致性、无障碍（axe-core）、性能探测、隐私扫描、PDF 检查、静态前端审查、脱敏导出和视觉回归；`sixpack.sh` 用一条命令跑完看板核心六件套，不再靠记性逐项回想。

### 05 · Motifs from one root · 母题同源，反模板反水印

**English.** A theme is not a texture pack. Declare the motif and motion vocabulary first; keep decorative layers disciplined — one or two layers (a material layer and a main motif layer, with at most one point accent) — with motif units readable at 6px or larger and a background that actually references the declared motif. Generic dot grids, aurora sweeps and full-page watermark patterns are rejected as foreign to the theme. The same discipline applies to charts: non-zero bars take theme semantic colors with visible progression, never neutral gray; height must stay proportional at every viewport.

**中文。** 主题不是贴图。先声明母题与动效语汇；装饰层数保持克制（1–2 层：一层材质、一层主纹，至多一处点题），纹样单元 ≥6px 可辨，主背景真实引用声明的母题。通用点阵、极光扫光和满屏水印式纹样一律打回。图表同理：非零柱子用主题语义色并体现深浅递进，不用无彩灰色；任何视口下柱高都要与数值成比例。

### 06 · The builder does not certify the build · 执行者不自评

**English.** Separation of duties applies to design. The person who writes the CSS cannot sign off on it. Sign-off requires an independent review pass, measured numbers at multiple viewport widths, and real screenshots next to the reference. A delivery must state what was measured and what was not: automated checks are not a screen reader, not a low-end device, not user testing. And clearing self-defined gates is not the same as Apple-level craft — this skill never claims otherwise.

**中文。** 分工原则同样适用于设计：写 CSS 的人不能给自己签“达标”。放行要同时有独立评审批次、多宽度实测数字、以及和参考产品的真实截图对照。交付必须写清哪些测了、哪些没测：自动检查不等于真实读屏器，不等于低端真机，也不等于真实用户测试。还有一句必须说在前面：过了自定门槛，不等于 Apple 级或顶级大师级，这套技能从不这么说。

### 07 · Per-project design memory · 项目设计记忆

**English.** A chosen style should become a file, not a habit. Once the user signs off, the palette, type voice, material, motif, motion, prohibitions and the reasoning behind each trade-off are frozen in a project design-rules document. Every later session reads it before starting; if a new request conflicts with it, the conflict is raised before any code changes. To change the style, change the file first, then the page — so the system survives handoffs, new chats and new contributors.

**中文。** 定下来的风格该变成一份文件，而不是靠记性。用户一确认，就把色板、字体气质、材质母题、动效、禁止项以及每次取舍的理由写进项目的《设计规则》文件。之后每次开工先读它；新需求跟它冲突，先问用户再动。风格要换，先改文件再改页面，这样系统才能扛得住交接、新会话和新的人接手。

---

## 包含什么 · What's inside

| 内容 | 说明 |
| --- | --- |
| `SKILL.md` | 主技能：需求调研卡、风格选项、Art Direction Loop、D1–D18 布局推导、P1–P8 工序硬门、工作流程、硬门摘要、十二关与页面类型边界 |
| `references/` | 18 份参考件：方向手册、口令词表、项目设计规则、12 类页面起手式、布局推导 D1–D18、P1–P8 工序、C-01…C-19 构件规范、十二关、交付清单、证据模板、图标/Token/母题规范、细节错题本、能力盘点与参考库 |
| `scripts/` | 20 个 Node / Python / Shell 检查脚本（见下） |
| `demo/index.html` | 脱敏演示工作台：虚构数据、七个职能域、浅色/深色共布局 |
| `docs/preview-light-v1519.jpg` · `docs/preview-dark-v1519.jpg` | 上图两张演示截图（1440×900，取自 v15.19 归档看板） |

**Scripts**

- **Dashboard QA** — `visual_audit.mjs`、`excellence_audit.mjs`、`theme_parity.mjs`、`grid_alignment.mjs`、`layout_rhythm_audit.mjs`、`theme_motif_audit.mjs`、`topbar_consistency.mjs`、`axis_lines.mjs`、`color_budget.py`、`stage_diff.py`
- **Accessibility & performance** — `a11y_audit.mjs`（内置 axe-core）、`perf_probe.mjs`
- **HTML / print / PDF** — `frontend_review.py`、`preflight_check.py`、`pdf_gate.py`
- **Privacy & sanitizing** — `privacy_scan.py`、`export_sanitized.py`
- **Process & regression** — `art_direction_check.py`、`screenshot_diff.py`、`sixpack.sh`

---

## 快速上手 · Quick start

```bash
# 安装：放进你的 Agent Skills 目录（任选其一）
cp -r kb-designer ~/.agents/skills/kb-designer
cp -r kb-designer ~/.claude/skills/kb-designer

# 1) 看板/工作台：多宽度视觉量测
node scripts/visual_audit.mjs --preview ./demo

# 2) 看板核心六件套：一条命令跑完核心硬门
bash scripts/sixpack.sh ./demo http://127.0.0.1:8787

# 3) 普通 HTML / 打印件：静态快扫
python3 scripts/frontend_review.py ./demo/index.html

# 4) 对外发送前：先用脱敏导出 + 隐私扫描
python3 scripts/export_sanitized.py ./dashboard.html -o ./demo-public.html
python3 scripts/privacy_scan.py ./demo-public.html
```

触发方式：对话里提到看板/界面“不好看、没高级感、配色不高级、要改布局”，或要求判断一版视觉改动够不够、交付前审核，或直接说 `$kb-designer`。

**Requirements** — Node 18+ for the browser-based dashboard scripts（通过本机 Chrome 的 DevTools 协议取值）; Python 3.9+ for the static/PDF/privacy scripts.

---

## 边界与诚实说明 · Scope & honesty

- This skill supplies a process and its gates, not a guarantee that every screen will look good — and it never describes clearing its own gates as Apple-level or master-level work.
- 这套技能提供的是流程和闸门，不保证任何屏幕都“好看”，也不把“过了自定门槛”说成 Apple 级或顶级大师级。
- Scripts measure only machine-checkable subsets. Aesthetic judgement, real screen-reader testing, low-end device testing and real user testing remain human work; if they were not done, the delivery notes must say so.
- 脚本只量机器可测的子项；美观判断、真实读屏器、低端真机、真实用户测试仍要人做，没做就必须在交付说明里写明。
- The demo uses fictional data and opens directly in any browser; no server is required.
- 演示页使用虚构数据，`demo/index.html` 用浏览器直接打开即可，不需要服务器。

## Method references · 方法参考

The method borrows principles, not pixels, from Dieter Rams' ten principles, Apple's Human Interface Guidelines (clarity, deference, depth), WCAG 2.x contrast and target-size guidance, *Refactoring UI* on hierarchy and spacing, and public teardowns of Linear, Raycast and Stripe Dashboard as tool-interface benchmarks.

方法借鉴的是原则，不是皮相：Dieter Rams 的十条原则、Apple HIG 的清晰/退让/纵深、WCAG 的对比度与触控尺寸要求、*Refactoring UI* 的层级与留白，以及 Linear、Raycast、Stripe Dashboard 作为工具型界面的公开拆解。


## 作者 · Author

<table>
  <tr>
    <td width="72" valign="middle">
      <img src="https://github.com/bolide110.png" width="56" height="56" alt="bolide110 avatar">
    </td>
    <td valign="middle">
      <b>bolide110</b><br>
      Builder of a personal knowledge-base system · 个人知识库系统搭建者<br>
      <a href="https://github.com/bolide110">github.com/bolide110</a>
    </td>
  </tr>
</table>

## License

MIT © 2026 bolide110
