# 图标系统规范（C7 图标/素材/插画）

> 2026-12-30｜kb-designer v1.2.0｜补 C7 缺口：从“写了素材纪律”升级为“同一套网格、描边、尺寸、命名、审计闸门”。

## 1. 统一规格（看板 UI 图标）

- 画布：`viewBox="0 0 24 24"`，20px live area + 2px 安全边，图形不出画布边。
- 描边：本看板统一 `stroke-width:1.6`、`round` 端点与圆角 join，`fill:none`、`stroke:currentColor`；不要同一屏混 1.2 / 2 / 面性图标。
- 显示尺寸：侧栏/顶栏/按钮内 16px；独立工具按钮 16–20px；不任意缩放，放大到 24 以上只用于空态插画。
- 外框与命中区：图标按钮桌面 36×36、手机 44×44；图标本身 16px，圆角按钮外框由控件 token 管理。
- 含义图标必须配文字标签（侧栏导航、按钮文本）；纯图标按钮必须有 `aria-label`（可加 `title` 悬停说明）。
- 装饰图形（纸纹、远山、竹石、印章）加 `aria-hidden="true"`，不进功能图标统计。
- 不用 emoji、字符符号（→、› 仅作方向提示，不单独承担功能语义）、外链图标字体当功能图标；新增图标先在本文件登记名称/路径再使用。

## 2. 现有图标清单（v15 实测）

- 侧栏导航：四宫格、任务清单、时钟、日历卡片（24 网格 / 1.6 描边 / 16 显示）。
- 顶栏工具：主题太阳/月亮、刷新、说明；图标按钮均有 `aria-label` + `title`。
- 侧栏竖排竹石与朱砂小印：装饰母题，SVG 自带 `aria-hidden`；不按 UI 图标描边标准约束。
- 方向提示：任务行尾 `›`、侧栏「写日记 →」用文本符号，需保证命中区由按钮/行容器提供。

## 3. 新增与检查

1. 新图标先按 24 网格、1.6 描边、round 端点画，`fill="none"` + `stroke="currentColor"`。
2. 图标按钮写 `aria-label`；装饰图形写 `aria-hidden="true"`。
3. 交付前跑：
   `node Skills/kb-designer/scripts/excellence_audit.mjs --preview <示例目录> --width 1440`
   要求 C7 四项全绿：24×24 viewBox、统一描边、图标按钮有名称、按钮/导航无 emoji。
4. 视觉复核：16px 下不糊、不抢文字；图标与文字视觉中线对齐（非盒中线）。

## 4. 参考来源

- Lucide Design Principles：24×24 画布、1px 安全区、2px 描边、圆端点 — https://lucide.dev/contribute/icons/design-principles
- Material Symbols：24dp 标准、2dp 描边、20dp 光学尺寸 — https://m3.material.io/styles/icons/designing-icons
- Icon Design Principles：统一画布/描边/圆角/细节层级与 3:1 对比 — https://lucky.graphics/learn/icon-design-principles-modern-interfaces/