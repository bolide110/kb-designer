#!/usr/bin/env python3
"""PDF 交付闸门（页数/尺寸/空白页/文字/字体嵌入/标签/图片DPI/色彩/出血）。
用法：pdf_gate.py <pdf> [--print] [--json out.json]
默认=电子交付口径（RGB  acceptable，出血 N/A，标签缺失 WARN）。
--print=印刷口径（要求 TrimBox/BleedBox 差≥8.5pt、图片≥300dpi、无 RGB 算子；不通过则 FAIL）。
退出码：0 无硬项；1 有 ERR。边界：不替代印刷厂打样/PDF-X 认证；未做真实打样仍标未验证。
"""
import sys, json, argparse, re
from pathlib import Path

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("pdf"); ap.add_argument("--print", dest="print_mode", action="store_true"); ap.add_argument("--json")
    a = ap.parse_args(); path = Path(a.pdf)
    if not path.exists(): print("ERR PDF 不存在"); sys.exit(1)
    try:
        import pymupdf
    except Exception:
        import fitz as pymupdf
    doc = pymupdf.open(path)
    res = {"file": str(path), "sizeKB": round(path.stat().st_size / 1024), "pages": doc.page_count, "mode": "print" if a.print_mode else "digital", "errors": [], "warns": [], "info": []}
    err, warn, info = res["errors"], res["warns"], res["info"]
    if doc.is_encrypted: err.append("PDF 已加密")
    if doc.page_count == 0: err.append("页数为 0")
    if not (doc.metadata or {}).get("title"): warn.append("缺少 PDF 标题元数据")
    if not (doc.metadata or {}).get("author"):
        info.append("作者元数据为空（外发件推荐保持为空）")
    # 字体
    seen = {}; non_embedded = []; type3 = 0; embedded = 0
    for page in doc:
        for f in page.get_fonts(full=True):
            x = f[0]
            if x in seen: continue
            sub = doc.xref_get_key(x, "Subtype")[1].lstrip("/")
            try: buf = doc.extract_font(x)[3] or b""
            except Exception: buf = b""
            if sub == "Type3":
                seen[x] = sub; type3 += 1; embedded += 1  # Type3 字形过程内嵌在文件里
            elif buf:
                seen[x] = sub; embedded += 1
            else:
                seen[x] = sub; non_embedded.append(f"xref {x} {sub} {f[3] or f[4]}")
    if non_embedded: err.append("存在未嵌入字体：" + "；".join(non_embedded[:5]))
    info.append(f"字体：{len(seen)} 个唯一字体，已嵌入/自包含 {embedded}（其中 Type3 字形 {type3}），未嵌入 {len(non_embedded)}")
    # 页面 / 文字 / 图片 / 出血
    texts = []; blank = []; img_count = 0; min_dpi = None; has_rgb = False; has_cmyk = False; bleed_ok = True; no_bleed_pages = []
    for i, page in enumerate(doc, 1):
        txt = page.get_text().strip(); texts.append(txt)
        if len(txt) < 10: blank.append(i)
        w, h = page.rect.width, page.rect.height
        if not ((abs(w - 595) <= 3 and abs(h - 842) <= 3) or (abs(w - 842) <= 3 and abs(h - 595) <= 3)):
            warn.append(f"第 {i} 页尺寸 {w:.1f}×{h:.1f}pt，不是标准 A4（数字稿可接受，印刷稿需确认）")
        try:
            mb, tb, bb = page.mediabox, page.trimbox, page.bleedbox
            bl = min(tb.x0 - bb.x0, tb.y0 - bb.y0, bb.x1 - tb.x1, bb.y1 - tb.y1)
        except Exception: bl = 0
        if bl < 8.5: no_bleed_pages.append(i); bleed_ok = False
        for im in page.get_images(full=True):
            img_count += 1; xref = im[0]
            rects = page.get_image_rects(xref) or []
            for r in rects:
                if r.width > 0 and r.height > 0:
                    dpi = min(im[2] / (r.width / 72), im[3] / (r.height / 72))
                    min_dpi = dpi if min_dpi is None else min(min_dpi, dpi)
            cs = im[5] if len(im) > 5 else ""
            if "CMYK" in str(cs).upper(): has_cmyk = True
            elif cs: has_rgb = True
        # 颜色算子粗检（文本/矢量）
        try:
            streams = page.get_contents()
            for s in streams:
                data = doc.xref_stream(s) or b""
                if re.search(rb"(?m)(?:^|\s)[\d.]+\s+[\d.]+\s+[\d.]+\s+(?:rg|RG)(?:\s|$)", data): has_rgb = True
                if re.search(rb"(?m)(?:^|\s)[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+(?:k|K)(?:\s|$)", data): has_cmyk = True
        except Exception: pass
    total = sum(len(t) for t in texts)
    if blank: err.append("疑似空白页：第 " + ",".join(map(str, blank)) + " 页")
    if total < 50: err.append("可提取文字过少（可能是图片或损坏）")
    res["textChars"] = total; res["images"] = img_count; res["minImageDPI"] = round(min_dpi, 1) if min_dpi else None
    info.append(f"页面：{doc.page_count} 页，标准 A4 {sum(1 for p in doc if (abs(p.rect.width-595)<=3 and abs(p.rect.height-842)<=3))}/{doc.page_count}，可提取文字 {total} 字，图片 {img_count} 张" + (f"，最低有效 {min_dpi:.0f}dpi" if min_dpi else ""))
    # 标签 / 语言
    cat = doc.pdf_catalog()
    struct = doc.xref_get_key(cat, "StructTreeRoot")[0] != "null"
    marked = "Marked true" in doc.xref_get_key(cat, "MarkInfo")[1] or doc.xref_get_key(cat, "MarkInfo")[1].find("true") > 0
    lang = doc.xref_get_key(cat, "Lang")
    tagged = struct and marked
    info.append(f"可访问标签：StructTreeRoot={'有' if struct else '无'} / Marked={'true' if marked else '无'} / Lang={lang[1] if lang[0]!='null' else '无'} / 标题显示={'有' if 'DisplayDocTitle' in doc.xref_get_key(cat, 'ViewerPreferences')[1] else '无'}")
    if not tagged: warn.append("未打标签（StructTreeRoot/Marked 缺失）：读屏器顺序无法保证")
    if lang[0] == "null": warn.append("缺少 /Lang 语言声明")
    info.append(f"颜色：检测到 RGB={'是' if has_rgb else '否'}，CMYK={'是' if has_cmyk else '否'}")
    if a.print_mode:
        if not bleed_ok: err.append("印刷口径：缺少 3mm 出血（出血框未超出成品框 ≥8.5pt，问题页：" + ",".join(map(str, no_bleed_pages[:5])) + "）")
        if has_rgb: err.append("印刷口径：存在 RGB 内容，未转 CMYK（需印厂色彩管理/转换）")
        if img_count and min_dpi is not None and min_dpi < 300: err.append(f"印刷口径：图片最低有效 {min_dpi:.0f}dpi < 300dpi")
    else:
        if not bleed_ok: info.append("出血：未设置（电子交付 N/A；如转印刷需另出血版）")
        if has_rgb: info.append("颜色：RGB（电子交付正常；印刷需转 CMYK）")
    # 输出
    print(f"=== PDF 闸门（{'印刷口径' if a.print_mode else '电子交付口径'}）{path.name} {res['sizeKB']}KB ===")
    for x in info: print("INFO " + x)
    for x in warn: print("WARN " + x)
    for x in err: print("ERR  " + x)
    if a.json: Path(a.json).write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(("PASS" if not err else f"FAIL {len(err)} 个硬项") + ("（有 WARN）" if warn and not err else ""))
    sys.exit(0 if not err else 1)

if __name__ == "__main__":
    main()
