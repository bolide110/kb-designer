#!/usr/bin/env python3
"""生成可外发的看板演示版（脱敏导出）。

用法：
    python3 Skills/kb-designer/scripts/export_sanitized.py \
        "/Users/bolide/Library/Application Support/知识工作台-r4/arch/desk5.html" \
        -o "中间产物/看板演示_脱敏版.html"

做什么：
  1. 读取看板原文件，只替换内嵌的 <script id="app-data" type="application/json"> 数据；
  2. 把持仓、待办、简报、日记、本机路径、域目录、系统状态全部换成虚构演示数据；
  3. 写出新文件后自动调用 privacy_scan.py 扫描，命中任何敏感项即失败退出（不产出可用外发件）。

边界：
  - 只适用于 desk5.html 这种内嵌 app-data 的单文件看板；
  - 输出是可外发的演示框架，不含任何真实个人数据；需要看真实数据时请直接打开本机 127.0.0.1:8787；
  - 如页面结构改动（app-data id 改名），脚本会直接报错而不是静默输出原文件。
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

DOMAINS = ["连横", "书生", "生财", "金准", "即答", "深研", "观界"]


def demo_payload() -> dict:
    """虚构演示数据：结构对齐后端 /api/status 返回，不含任何真实信息。"""
    now = "2026-01-02 09:00"
    return {
        "status": {
            "generated_at": now,
            "market": {
                "at": "09:00",
                "day": "2026010209",
                "items": [
                    {"name": "示例指数 A", "price": 1000.0, "chg": 0.42, "at": "09:00"},
                    {"name": "示例指数 B", "price": 2000.0, "chg": -0.18, "at": "09:00"},
                    {"name": "示例指数 C", "price": 3000.0, "chg": 0.05, "at": "09:00"},
                    {"name": "示例商品 D", "price": 400.0, "chg": -0.31, "at": "09:00"},
                ],
                "note": None,
            },
            "holdings": {
                "at": now,
                "kind": "演示数据 · 不含真实持仓",
                "quote_at": "2026010209 09:00",
                "rows": [
                    {
                        "name": "示例成长 ETF", "code": "000001", "pos": 2000.0, "price": 1.20, "cost": 1.00,
                        "mkt": 2400.0, "w": 0.24, "target": 0.25, "gap": 0.01,
                        "pnl_pct": 0.20, "pnl": 400.0, "order": "", "order_raw": "",
                        "conditions": [], "price_src": "行情", "chg": 0.42, "today": 10.0,
                    },
                    {
                        "name": "示例稳健 ETF", "code": "000002", "pos": 1000.0, "price": 1.10, "cost": 1.00,
                        "mkt": 1100.0, "w": 0.11, "target": 0.10, "gap": -0.01,
                        "pnl_pct": 0.10, "pnl": 100.0, "order": "", "order_raw": "",
                        "conditions": [], "price_src": "行情", "chg": 0.18, "today": 2.0,
                    },
                ],
                "plan": [],
                "sum": {"total": 10000, "mkt": 3500, "cost": 3000, "pnl": 500, "today": 12, "cash": 6500, "util": 35.0},
            },
            "automations": {"status": "ok", "items": []},
            "codex": {"auth_mode": "demo", "plan": None, "refreshed": now, "note": "演示数据"},
            "domains": [
                {"key": k, "dir": "示例目录/" + k, "last_md": "示例.md", "file": "示例.md", "days": 0.0, "note": None}
                for k in DOMAINS
            ],
            "ledger": {"path": "示例台账", "at": now, "next": "示例事项"},
            "quota": {
                "codex": {"limit_reached": False, "used_pct": 42, "reset_at": "2026-01-03 09:00", "note": "演示数据"},
                "doubao": {"used_pct": 28},
            },
            "queue": {"status": "ok", "note": "演示数据"},
            "kb_partial": False,
            "kb_at": now,
            "warnings": [],
            "served_at": now,
            "age_sec": 0,
            "data_age_min": 0,
        },
        "tasks": [
            {
                "id": "demo-1",
                "created": "2025-12-10 09:00",
                "dom": "连横",
                "text": "示例任务：整理本周会议纪要",
                "state": "done",
                "note": "",
                "updated": "2026-01-01 10:00",
                "desc": "用于演示的任务卡片，不代表任何真实事项。",
                "meta": "演示",
                "source": "demo",
                "kb_key": "",
                "model": "doubao",
                "done_at": "2026-01-01 10:00",
            },
            {
                "id": "demo-2",
                "created": "2025-12-17 11:00",
                "dom": "书生",
                "text": "示例任务：核对月度账单模板",
                "state": "doing",
                "note": "",
                "updated": "2026-01-02 08:30",
                "desc": "用于演示的任务卡片，不代表任何真实事项。",
                "meta": "演示",
                "source": "demo",
                "kb_key": "",
                "model": "doubao",
                "done_at": "",
            },
            {
                "id": "demo-3",
                "created": "2025-12-24 08:40",
                "dom": "深研",
                "text": "示例任务：补充竞品资料清单",
                "state": "done",
                "note": "",
                "updated": "2026-01-02 08:55",
                "desc": "用于演示的任务卡片，不代表任何真实事项。",
                "meta": "演示",
                "source": "demo",
                "kb_key": "",
                "model": "doubao",
                "done_at": "2026-01-02 08:55",
            },
            {
                "id": "demo-4",
                "created": "2025-12-31 14:20",
                "dom": "即答",
                "text": "示例任务：整理常见问题答复口径",
                "state": "done",
                "note": "",
                "updated": "2026-01-01 16:10",
                "desc": "用于演示的任务卡片，不代表任何真实事项。",
                "meta": "演示",
                "source": "demo",
                "kb_key": "",
                "model": "doubao",
                "done_at": "2026-01-01 16:10",
            },
        ],
        "brief": {
            "items": [
                {
                    "date": "2026-01-02",
                    "md": "# 示例每日简报\n\n这是一份脱敏演示简报，不包含任何真实内容。\n\n- 今日重点：演示任务流转\n- 明日提醒：演示简报打开\n",
                    "path": "示例目录/示例简报.md",
                    "mtime": now,
                    "size": 0,
                }
            ],
            "root": "示例目录/每日简报",
            "pipe": {"auto": "on", "last_at": now, "verdict": "ok", "reason": "演示数据"},
        },
        "backlog": {
            k: {
                "domain": k,
                "open": 0,
                "oldest_open_sec": None,
                "oldest_text": "",
                "mtime": now,
                "bytes": 0,
                "exists": True,
            }
            for k in DOMAINS
        },
        "deepseek": {"connected": False, "tail": "", "msg": "演示数据", "balance": {"available": False, "total": "0", "currency": "CNY"}},
        "diary": {"name": "示例日记", "mtime": now, "size": 0, "md": "这是一份脱敏后的演示日记，不包含任何个人记录。\n"},
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="看板脱敏导出（生成可外发演示版）")
    ap.add_argument("source", help="desk5.html 路径")
    ap.add_argument("-o", "--output", required=True, help="输出 HTML 路径")
    ap.add_argument("--skip-scan", action="store_true", help="跳过隐私扫描（不建议）")
    args = ap.parse_args()

    src = Path(args.source).expanduser()
    out = Path(args.output).expanduser()
    if not src.exists():
        print("找不到输入文件：" + str(src), file=sys.stderr)
        return 2
    raw = src.read_text(encoding="utf-8", errors="strict")
    pat = re.compile(r'(<script\s+id="app-data"\s+type="application/json">)([\s\S]*?)(</script>)')
    if not pat.search(raw):
        print("没找到 <script id=\"app-data\" type=\"application/json\">，拒绝导出（避免把原数据直接外发）", file=sys.stderr)
        return 2

    # 先记下真实数据里最容易泄出去的快照值（首屏静态 HTML 常与 app-data 重复，必须一并清掉）
    real_data = json.loads(pat.search(raw).group(2))
    payload = json.dumps(demo_payload(), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    clean = pat.sub(lambda m: m.group(1) + payload + m.group(3), raw, count=1)
    # 同步左侧导航里写死的数量占位，避免演示版显示真实数量
    clean = re.sub(r'(<em id="navTaskCount">)\d+(</em>)', r'\g<1>3\g<2>', clean, count=1)
    clean = re.sub(r'(<button[^>]*data-nav="assets"[\s\S]*?<span>资产持仓</span><em>)\d+(</em>)', r'\g<1>2\g<2>', clean, count=1)
    clean = re.sub(r'(<button[^>]*data-nav="brief"[\s\S]*?<span>每日简报</span><em>)\d+(</em>)', r'\g<1>1\g<2>', clean, count=1)
    # 同步首屏 hero / 侧栏 / 焦点卡里写死的真实快照占位（页面静态 HTML 自带，JS 不一定会重绘）
    clean = re.sub(r'(<div class="hero-num" id="totalNum">)[^<]*(</div>)', r'\g<1>10,000\g<2>', clean, count=1)
    clean = re.sub(r'(<b id="utilNum">)[^<]*(</b>)', r'\g<1>35.0%\g<2>', clean, count=1)
    clean = re.sub(r'(<i id="utilBar" style="width:)[^"]*(")', r'\g<1>35.0%\g<2>', clean, count=1)
    clean = re.sub(r'<b class="(?:up|down)" id="pnlPct">[^<]*</b>', '<b class="up" id="pnlPct">+5.00%</b>', clean, count=1)
    clean = re.sub(r'(<b id="cashPct">)[^<]*(</b>)', r'\g<1>65.0%\g<2>', clean, count=1)
    clean = re.sub(r'<b class="(?:up|down)" id="pnlNum">[^<]*</b>', '<b class="up" id="pnlNum">+500</b>', clean, count=1)
    clean = re.sub(r'(<span>持仓只数</span><b>)[^<]*(</b>)', r'\g<1>2 只\g<2>', clean, count=1)
    clean = re.sub(r'(<span>持仓更新</span><b>)[^<]*(</b>)', r'\g<1>01-02\g<2>', clean, count=1)
    clean = re.sub(r'<div class="sysline"><span class="dot (?:warn|ok|bad)"></span><span>[^<]*</span></div>', '<div class="sysline"><span class="dot ok"></span><span>Codex 额度正常（演示）</span></div>', clean, count=1)
    clean = re.sub(r'<div class="quota-row"><span class="dot (?:warn|ok|bad)"></span><span>[^<]*</span></div>', '<div class="quota-row"><span class="dot ok"></span><span>Codex 额度充足（演示数据），可派给豆包或 Codex。</span></div>', clean, count=1)
    clean = re.sub(r'查看全部 \d+ 只持仓 →', '查看全部 2 只持仓 →', clean)
    clean = re.sub(r'(<div class="kpi"><span>持仓只数</span><b[^>]*>)\d+ 只(</b></div>)', r'\g<1>2 只\g<2>', clean, count=1)
    # 二次兜底：原数据已整段替换；若页面其它位置仍残留用户目录路径，直接报错
    leftover = sorted(set(re.findall(r"/Users/[A-Za-z0-9._-]+|C:\\\\Users\\\\[^\\\\\s]+", clean)))
    if leftover:
        print("仍残留本机路径，拒绝输出：" + ", ".join(leftover[:5]), file=sys.stderr)
        return 1
    # 真实快照值二次兜底：真实持仓汇总/涨跌幅/持仓名/持仓日期只要还在输出里，就拒绝外发
    hs = (real_data.get("status") or {}).get("holdings") or {}
    hsum = hs.get("sum") or {}
    tokens = set()
    def add_num(v, unit=""):
        try:
            f = float(v)
        except Exception:
            return
        if abs(f) < 1000 and not unit:
            return
        if unit and abs(f) < 1:
            return
        if unit:
            for d in (1, 2):
                t = f"{f:.{d}f}{unit}"
                tokens.add(t)
                if t.startswith("-"):
                    tokens.add("−" + t[1:])
        else:
            n = int(round(f))
            if 1900 <= abs(n) <= 2100:
                return
            tokens.add(f"{n:,}")
            tokens.add(str(n))
            if n < 0:
                tokens.add("−" + f"{abs(n):,}")
                tokens.add("−" + str(abs(n)))
    for k in ("total", "pnl_all", "pnl", "mkt", "cost", "cash"):
        if k in hsum:
            add_num(hsum[k])
    for k in ("pnl_all_pct", "util"):
        if hsum.get(k) is not None:
            add_num(hsum[k], "%")
    for row in hs.get("rows") or []:
        nm = (row.get("name") or "").strip()
        if len(nm) >= 3:
            tokens.add(nm)
    at_date = str(hs.get("at") or "")
    mmdd = re.search(r"\d{4}-(\d{2}-\d{2})", at_date)
    if mmdd:
        tokens.add(mmdd.group(1))
    leaked = sorted(t for t in tokens if t and t in clean)
    if leaked:
        print("仍残留真实快照值，拒绝输出：" + ", ".join(leaked[:8]), file=sys.stderr)
        return 1

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(clean, encoding="utf-8")
    print("已写出脱敏演示版：" + str(out) + f"（{len(clean)} 字符）")
    if args.skip_scan:
        print("已跳过隐私扫描")
        return 0
    scan = Path(__file__).resolve().parent / "privacy_scan.py"
    if not scan.exists():
        print("找不到 privacy_scan.py，无法验证：", file=sys.stderr)
        return 1
    r = subprocess.run([sys.executable, str(scan), str(out)])
    if r.returncode != 0:
        print("外发件未通过 privacy_scan，请勿发送。", file=sys.stderr)
        return 1
    print("外发件通过 privacy_scan，可用于演示/分享。")
    return 0


if __name__ == "__main__":
    sys.exit(main())