#!/usr/bin/env python3
"""交付前通用预检（普通 HTML + 可选 PDF）。
用法：preflight_check.py <html文件> [--pdf <pdf文件>]
定位：只做静态结构与 PDF 基础核验；视觉/对比度/交互仍需浏览器实测。
退出码：0 无硬项；1 有 ERR。
"""
import re, sys, argparse
from pathlib import Path

def check_html(path: Path):
    text = path.read_text(encoding="utf-8", errors="ignore")
    findings = []  # (level, msg)
    low = text.lower()
    if "<!doctype html" not in low: findings.append(("ERR", "缺少 <!doctype html>"))
    if not re.search(r"<html[^>]*\blang\s*=", text, re.I): findings.append(("ERR", "<html> 缺少 lang"))
    if not re.search(r"<meta[^>]*charset\s*=", text, re.I): findings.append(("ERR", "缺少 charset"))
    if not re.search(r"<meta[^>]*name=[\"']viewport[\"']", text, re.I): findings.append(("ERR", "缺少 viewport"))
    tm = re.search(r"<title[^>]*>(.*?)</title>", text, re.I | re.S)
    if not tm or not tm.group(1).strip(): findings.append(("ERR", "缺少或空 <title>"))
    for pat, label in [(r"lorem ipsum", "Lorem ipsum 占位"), (r"\bTODO\b", "TODO 占位"), (r"\bTBD\b", "TBD 占位"), (r"此处待补|待补充内容", "待补占位"), (r"占位符", "占位符")]:
        if re.search(pat, text, re.I): findings.append(("ERR", f"发现占位内容：{label}"))
    for m in re.finditer(r"<img\b[^>]*>", text, re.I):
        if not re.search(r"\balt\s*=", m.group(0), re.I): findings.append(("ERR", "img 缺少 alt"))
    for m in re.finditer(r"<button\b([^>]*)>(.*?)</button>", text, re.I | re.S):
        attrs, inner = m.group(1), re.sub(r"<[^>]+>", "", m.group(2)).strip()
        if not inner and not re.search(r"aria-label\s*=|\btitle\s*=", attrs, re.I):
            findings.append(("ERR", "纯图标按钮缺少 aria-label/title"))
    ids = re.findall(r"\bid=[\"']([^\"']+)[\"']", text)
    dups = sorted({x for x in ids if ids.count(x) > 1})
    if dups: findings.append(("ERR", f"重复 id：{', '.join(dups[:5])}"))
    interactive = bool(re.search(r"<(button|input|select|textarea|a\b)", text, re.I))
    if interactive and "focus-visible" not in text: findings.append(("ERR", "有交互元素但无 :focus-visible"))
    has_motion = bool(re.search(r"@keyframes|animation\s*:|transition\s*:", text, re.I))
    if has_motion and "prefers-reduced-motion" not in text: findings.append(("WARN", "有动效但无 prefers-reduced-motion"))
    if interactive and "touch-action" not in text: findings.append(("WARN", "有交互但无 touch-action"))
    if "data:image/" in text.lower(): findings.append(("WARN", "疑似 base64 内嵌图片，检查体积与缓存"))
    if re.search(r"target=[\"']_blank[\"']", text, re.I) and "noopener" not in low: findings.append(("WARN", "target=_blank 缺 rel=noopener"))
    h1 = len(re.findall(r"<h1\b", text, re.I))
    if h1 != 1: findings.append(("WARN", f"<h1> 数量为 {h1}（通常建议 1 个）"))
    if "@media print" not in low: findings.append(("WARN", "未见 @media print（如不打印可忽略）"))
    return findings

def check_pdf(path: Path):
    findings = []
    if not path.exists(): return [("ERR", f"PDF 不存在：{path}")]
    try:
        import pymupdf
    except Exception:
        try: import fitz as pymupdf
        except Exception: return [("WARN", "未安装 pymupdf，跳过 PDF 结构检查")]
    doc = pymupdf.open(path)
    if doc.page_count == 0: findings.append(("ERR", "PDF 页数为 0"))
    blanks = []
    for i, page in enumerate(doc, 1):
        txt = page.get_text().strip()
        w, h = page.rect.width, page.rect.height
        if not ((abs(w - 595) < 8 and abs(h - 842) < 8) or (abs(w - 842) < 8 and abs(h - 595) < 8)):
            findings.append(("WARN", f"第 {i} 页不是 A4 尺寸：{w:.1f}×{h:.1f}pt"))
        if len(txt) < 10: blanks.append(i)
    if blanks: findings.append(("ERR", f"疑似空白页：第 {', '.join(map(str, blanks))} 页"))
    total = sum(len(p.get_text().strip()) for p in doc)
    if total < 50: findings.append(("ERR", "PDF 可提取文字过少（可能是图片或损坏）"))
    findings.append(("INFO", f"PDF 基础：{doc.page_count} 页，可提取文字 {total} 字"))
    return findings

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("html")
    ap.add_argument("--pdf")
    a = ap.parse_args()
    fs = check_html(Path(a.html))
    if a.pdf: fs += check_pdf(Path(a.pdf))
    errs = [x for x in fs if x[0] == "ERR"]
    for lv, msg in fs: print(f"{lv} {msg}")
    print("PASS" if not errs else f"FAIL {len(errs)} 个硬项")
    sys.exit(0 if not errs else 1)

if __name__ == "__main__":
    main()
