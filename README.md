# kb-designer

一个给知识库看板、工作台、后台、长页和打印件用的 AI 设计技能（Agent Skill）。不是配色词表，而是一套能落地的设计流程：先调研用户要的感觉，再出 2–3 套方向，用可量化的硬门和 15 个本地检查脚本实测，最后按诚实口径交付。

## 它解决什么问题

- 让 AI 不只会说“更高级一点”，而是把“高级 / 太素 / 太花 / 颜色有点粉”翻译成具体开关。
- 给看板类界面一套可核对的硬门：对比度、字号、圆角、触控、对齐、性能、无障碍、主题一致。
- 每个检查脚本都能在本地跑，出红就不能交付。
- 强约束流程：先用户调研与风格选项，再实现；执行者不能自评达标。

## 安装

把整个目录放到你所用客户端的 skills 目录里即可（二选一）：

```bash
# 通用 Agent Skills 目录
cp -r kb-designer ~/.agents/skills/kb-designer
# Claude Code
cp -r kb-designer ~/.claude/skills/kb-designer
```

触发方式：对话里提到看板/界面不好看、没高级感、要改配色或布局、交付前审核，或直接说 `$kb-designer`。

## 包含什么

- `SKILL.md`：主技能，流程 + 硬门摘要 + 页面类型边界。
- `references/`：11 份参考件——需求与方向手册、用户口令词表、项目设计规则、12 类页面起手式、图标系统、Token 系统、母题分层、专业交付十二关、交付清单等。
- `scripts/`：15 个 Node/Python 检查脚本：
  - 看板视觉与一致性：`visual_audit.mjs`、`excellence_audit.mjs`、`theme_parity.mjs`、`grid_alignment.mjs`、`theme_motif_audit.mjs`、`topbar_consistency.mjs`
  - 无障碍与性能：`a11y_audit.mjs`（内置 axe-core）、`perf_probe.mjs`
  - 静态与印刷：`frontend_review.py`、`preflight_check.py`、`pdf_gate.py`
  - 隐私与脱敏：`privacy_scan.py`、`export_sanitized.py`
  - 流程与回归：`art_direction_check.py`、`screenshot_diff.py`

## 快速上手

```bash
# 1) 扫一版静态示例（多宽度视觉量测）
node scripts/visual_audit.mjs --preview ./my-page

# 2) 普通 HTML / 打印件静态快扫
python3 scripts/frontend_review.py ./my-page/index.html

# 3) 交付前对外发送：先扫隐私
python3 scripts/privacy_scan.py ./my-page/index.html
```

脚本依赖：Node 18+（看板脚本通过本机 Chrome 的 DevTools 协议取实测值）、Python 3.9+。看板类脚本需要页面能通过 `--preview <目录>` 或 `--url <地址>` 访问。

## 使用要求与边界

- 这套技能主张“先定门槛、先量再改、执行者不自评”，不是一套能保证获奖的审美模板。
- 不把“达到自定门槛”说成 Apple 级或大师级；交付必须写实测值和未过项。
- 脚本的自动检查不等于真实读屏器、低端真机或真实用户测试；这些未做就要在交付里写明。

## 许可

MIT，见 [LICENSE](./LICENSE)。
