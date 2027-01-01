# 设计 Token 体系（C9 设计系统与 token）

> 2026-12-30｜kb-designer v1.2.0｜补 C9：从“有 CSS 变量”升级为“三层 token 纪律 + 双主题同角色 + 可审计”。

## 1. 三层 token（借 W3C DTCG 2025.10 / 业界三层法）

| 层级 | 作用 | 本看板示例 | 谁能改 |
|---|---|---|---|
| Primitive 原始值 | 只描述值，不描述用途 | `#2E5A66`、`rgba(35,48,42,.12)` | 只在换整套色板时改 |
| Semantic 语义角色 | 描述用途，主题切换只换这一层 | `--bg`、`--surface`、`--ink`、`--muted`、`--accent`、`--accent-soft`、`--ok`、`--warn`、`--up`、`--down` | 组件只读这一层 |
| Component 组件 token | 单组件必要时偏离语义层 | 按钮/抽屉/图表如必须独立才建 | 尽量少建，先复用语义层 |

规则：
- 组件 CSS 必须写 `var(--语义名)`，不直接写裸 hex；新增颜色先判断能不能复用现有语义角色。
- 浅深主题必须定义**同名全套语义 token**；主题切换只换 `body.light` / `body.dark` 上的语义值，不改布局与组件结构。
- token 名描述“用途”而不是“看起来的颜色”：写 `--accent`、`--surface2`，不写 `--blueButton`、`--grayCard`。
- 语义 token 最小集（当前 24 个）：底色/侧栏/三层表面、三级边框、正文/次正文/弱文字、强调/强调柔色/强调边、成功/警告/涨/跌及各自 soft。
- 间距/圆角/动效：新增大改时先命名再引用（例 `--space-3`、`--radius-panel`、`--motion-fast`、`--motion-signature`）；旧页面保持现有实测值，不为一轮小改批量重命名导致回归。
- **v15 当前落地边界（2026-12-30 补）**：颜色语义 token 已 24 个全量落 CSS；间距、圆角、动效 token 尚未命名落 CSS（仍为组件内字面值），不得误以为三层 token 已全量实施。

## 2. 当前看板 token 纪律

- 浅色：中性宣纸底 `--bg #EDF0E9`、卡片 `--surface #F9FAF5`、主强调黛青 `--accent #2E5A66`、柔色卡 `--accent-soft #E2ECEB`、朱砂 `#A8471F` 只留印章与涨色。
- 深色：深咖底 `#100F0C`、卡片 `#191612`、主强调琥珀 `#E9A066`；与浅色同名同角色，不增删布局。
- 双主题检查：`theme_parity.mjs` 比几何差异 0；`excellence_audit.mjs` 比 24 个语义 token 双主题都有值、核心 5 个 token 双值不同。

## 3. 交付前检查

```bash
node Skills/kb-designer/scripts/theme_parity.mjs --preview <示例目录> --width 1600
node Skills/kb-designer/scripts/theme_motif_audit.mjs --preview <示例目录>
node Skills/kb-designer/scripts/excellence_audit.mjs --preview <示例目录> --width 1440
```
要求：主题布局差异 0；母题通过；C9 两项全绿（语义 token 全量、核心 5 个 token 双值）。

## 4. 参考来源

- W3C Design Tokens Format Module 2025.10 — https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/
- 三层 token（primitive / semantic / component）与命名 — https://adamarant.com/en/blog/design-token-naming-conventions-a-3-tier-system-that-scales
- 语义 token 架构：组件只读语义层，主题只换语义层 — https://jubayer910.hashnode.dev/design-tokens-in-2026-from-figma-variables-to-code