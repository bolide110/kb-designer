#!/usr/bin/env python3
"""按 Vercel Web Interface Guidelines 的常见硬项做静态快扫（非完整浏览器审查）。
用法：frontend_review.py <html文件> [css/js文件...]
输出 file:line + 问题；发现硬项 exit 1，否则 exit 0。
2026-12-30 v2：静态/打印件（无交互控件）不再要求 focus-visible / color-scheme / touch-action / reduced-motion，改报 INFO=N/A。"""
import re, sys
from pathlib import Path

CSS_CHECKS = [
    ("ERR", re.compile(r"transition\s*:\s*all\b"), "transition: all → 列明属性"),
    ("ERR", re.compile(r"user-scalable\s*=\s*no|maximum-scale\s*=\s*1"), "禁止禁用缩放"),
    ("WARN", re.compile(r"outline\s*:\s*(none|0)\b"), "outline:none → 需有 focus-visible 替代"),
]

def scan(path: Path):
    text = path.read_text(errors="ignore")
    lines = text.splitlines()
    findings = []
    for i, line in enumerate(lines, 1):
        for level, rx, msg in CSS_CHECKS:
            if rx.search(line):
                findings.append((level, path, i, msg))
        if re.search(r"<(div|span)\b[^>]*\bonclick\s*=", line, re.I):
            findings.append(("ERR", path, i, "div/span 带 onclick → 改用 button/a"))
        if re.search(r"<img\b(?![^>]*\balt\s*=)", line, re.I):
            findings.append(("ERR", path, i, "img 缺 alt"))
        if re.search(r"<button\b[^>]*>\s*<i\b[^>]*>\s*</i>\s*</button>", line, re.I):
            findings.append(("WARN", path, i, "图标按钮需 aria-label"))
    # holistic checks on html
    if path.suffix.lower() in (".html", ".htm"):
        interactive = re.search(r"<(button|input|select|textarea|details|summary)\b|<a\b[^>]*\bhref\s*=|\bonclick\s*=|\btabindex\s*=|\bcontenteditable", text, re.I)
        if not interactive:
            findings.append(("INFO", path, 0, "静态/打印文档：无交互控件，focus-visible / color-scheme / touch-action / prefers-reduced-motion 四项不适用（N/A）"))
        else:
            if "focus-visible" not in text:
                findings.append(("ERR", path, 0, "全文无 :focus-visible 规则（键盘焦点不可见）"))
            # 只认 CSS 属性 color-scheme:，不能把 prefers-color-scheme 当已设置
            if not re.search(r"(^|[;{\s])color-scheme\s*:", text):
                findings.append(("WARN", path, 0, "未见 CSS color-scheme 属性（深色系统原生控件会不一致）"))
            if "touch-action" not in text:
                findings.append(("WARN", path, 0, "未见 touch-action: manipulation"))
            if "prefers-reduced-motion" not in text and "@media" in text:
                findings.append(("WARN", path, 0, "未见 prefers-reduced-motion"))
    # dedupe
    seen = set(); out = []
    for f in findings:
        key = (f[0], f[1], f[2], f[3])
        if key not in seen:
            seen.add(key); out.append(f)
    return out

def main():
    if len(sys.argv) < 2:
        print("用法：frontend_review.py <html> [files...]"); return 2
    bad = 0
    for arg in sys.argv[1:]:
        p = Path(arg)
        if not p.is_file():
            print(f"{p}:0 - 文件不存在"); bad += 1; continue
        for level, path, line, msg in scan(p):
            print(f"{level} {path}:{line} - {msg}")
            if level == "ERR": bad += 1
    print("PASS" if bad == 0 else f"FAIL {bad} 个硬项")
    return 0 if bad == 0 else 1

if __name__ == "__main__":
    raise SystemExit(main())
