#!/usr/bin/env python3
"""隐私/敏感信息扫描（HTML/PDF/图片元数据）。
用法：privacy_scan.py <html|pdf|图片...> [--json out.json]
规则：手机号、身份证、银行卡、邮箱、内网IP、API密钥、真实用户目录路径；图片 EXIF（GPS/设备/作者/软件）；PDF 作者等元数据。
退出码：发现命中 1；无命中 0。提示：命中不等于泄露，需人工确认是否必须脱敏；外发版必须清零。
"""
import re, sys, json, argparse
from pathlib import Path

PATTERNS = [
    ("手机号", re.compile(r"(?<!\d)1[3-9]\d{9}(?!\d)")),
    ("身份证号", re.compile(r"(?<!\d)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)")),
    ("银行卡号", re.compile(r"(?<!\d)\d{16,19}(?!\d)")),
    ("邮箱", re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")),
    ("内网IP", re.compile(r"\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b")),
    ("API密钥", re.compile(r"(?:sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|Bearer\s+[A-Za-z0-9._-]{20,}|api[_-]?key\s*[:=]\s*['\"]?[A-Za-z0-9_-]{12,})")),
    ("用户目录路径", re.compile(r"/Users/[A-Za-z0-9._-]+|C:\\\\Users\\\\[^\\\\\s]+")),
]

def mask(s):
    s = s.strip()
    if len(s) <= 6: return s[0] + "***"
    return s[:2] + "***" + s[-2:]

def scan_text(text, label):
    hits = []
    for i, line in enumerate(text.splitlines(), 1):
        for name, rx in PATTERNS:
            for m in rx.finditer(line):
                hits.append({"type": name, "where": f"{label}:{i}", "sample": mask(m.group(0))})
    return hits

def scan_html(path: Path):
    import re as _re
    raw = path.read_text(encoding="utf-8", errors="ignore")
    txt = _re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", " ", raw, flags=_re.I)
    txt = _re.sub(r"<[^>]+>", " ", txt)
    hits = scan_text(txt, path.name)
    hits += scan_text(_re.sub(r"<[^>]+>", " ", raw)[:0], path.name)  # no-op
    # also scan source attributes/comments for keys/paths (not visible text)
    hits += [h for h in scan_text(raw, path.name + " 源码") if h["type"] in ("API密钥", "用户目录路径")]
    return hits, raw

def scan_pdf(path: Path):
    import pymupdf
    doc = pymupdf.open(path)
    hits = []
    meta = doc.metadata or {}
    # 只把 author 当作敏感元数据；creator/producer/title 是正常工具与标题信息，不误报
    for k in ("author",):
        v = (meta.get(k) or "").strip()
        if v:
            hits.append({"type": "PDF元数据", "where": f"{path.name} meta.{k}", "sample": mask(v)})
    for i, page in enumerate(doc, 1):
        hits += scan_text(page.get_text(), f"{path.name} p{i}")
    return hits

def scan_image(path: Path):
    from PIL import Image
    hits = []
    try:
        im = Image.open(path)
        ex = im.getexif() or {}
        tags = {0x010F: "相机厂商", 0x0110: "相机型号", 0x013B: "作者", 0x0131: "软件", 0x9003: "拍摄时间", 0x8825: "GPS"}
        for k, name in tags.items():
            if k in ex and ex[k]: hits.append({"type": "图片EXIF", "where": f"{path.name} {name}", "sample": mask(str(ex[k]))})
        if 0x8769 in ex:
            try:
                sub = ex.get_ifd(0x8769)
                for k, name in tags.items():
                    if k in sub and sub[k]: hits.append({"type": "图片EXIF", "where": f"{path.name} {name}", "sample": mask(str(sub[k]))})
            except Exception: pass
    except Exception as e:
        hits.append({"type": "图片读取失败", "where": path.name, "sample": str(e)[:80]})
    return hits

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("paths", nargs="+"); ap.add_argument("--json")
    a = ap.parse_args(); allhits = []
    for p in map(Path, a.paths):
        if p.suffix.lower() in (".html", ".htm"):
            hits, raw = scan_html(p)
            # linked local images
            for m in re.finditer(r"<img[^>]+src=[\"']([^\"']+)[\"']", raw, re.I):
                src = m.group(1)
                if not src.startswith(("http", "data:")):
                    ip = (p.parent / src).resolve()
                    if ip.exists() and ip.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"): hits += scan_image(ip)
            allhits += hits
        elif p.suffix.lower() == ".pdf": allhits += scan_pdf(p)
        elif p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"): allhits += scan_image(p)
        else: print(f"SKIP 不支持：{p}")
    # dedupe
    seen = set(); uniq = []
    for h in allhits:
        k = (h["type"], h["where"], h["sample"])
        if k not in seen: seen.add(k); uniq.append(h)
    for h in uniq: print(f"[{h['type']}] {h['where']} -> {h['sample']}")
    print(f"{'PASS 未发现明显敏感信息' if not uniq else 'HIT ' + str(len(uniq)) + ' 处（外发版需清零；内部件请确认是否必须保留）'}")
    if a.json: Path(a.json).write_text(json.dumps(uniq, ensure_ascii=False, indent=2), encoding="utf-8")
    sys.exit(0 if not uniq else 1)
if __name__ == "__main__": main()
