#!/usr/bin/env python3
"""彩色预算（总量 + 分布）实测 v1.4.0
用法：python3 color_budget.py <截图1.png> [截图2.png ...] [--max 6] [--soft 3.5] [--json out.json]

量什么：
  1) 高饱和像素占比 = (max(R,G,B)-min(R,G,B)) > 40 的像素 ÷ 总像素（含白底，不裁剪）
  2) 分布：按 12 列 × 8 行网格列出占比最高的 8 个格子（说明彩色集中在哪里），并列色相占比
判红：占比 > --max（默认 6%）；软指标提示：> --soft（默认 3.5%）
限制：这是"截图层面"的粗略量度，不等于 WCAG 对比度，也不判断颜色方案对不对；深色主题下同一色板测出的占比会偏高，跨主题比较只看趋势。
"""
import sys, json
import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:]]
kw = {}
files = []
i = 0
while i < len(args):
    a = args[i]
    if a == '--max': kw['max'] = float(args[i+1]); i += 2; continue
    if a == '--soft': kw['soft'] = float(args[i+1]); i += 2; continue
    if a == '--json': kw['json'] = args[i+1]; i += 2; continue
    files.append(a); i += 1
if not files:
    print('用法: color_budget.py <截图.png> [...] [--max 6] [--soft 3.5] [--json out.json]'); sys.exit(2)
MX = kw.get('max', 6.0); SOFT = kw.get('soft', 3.5)

def hue_name(h):
    names = [(15,'红'),(40,'橙'),(70,'黄'),(160,'绿'),(195,'青'),(255,'蓝'),(290,'紫'),(340,'品红'),(361,'红')]
    for t, n in names:
        if h < t: return n
    return '红'

report = []
anyred = False
for f in files:
    im = Image.open(f).convert('RGB')
    a = np.asarray(im).astype(np.int16)
    w, h = im.size
    r, g, b = a[...,0], a[...,1], a[...,2]
    mx = a.max(axis=2); mn = a.min(axis=2)
    sat = mx - mn
    mask = sat > 40
    ratio = mask.sum() / mask.size * 100
    # 网格分布
    GX, GY = 12, 8
    cells = []
    for gy in range(GY):
        for gx in range(GX):
            y0, y1 = int(h*gy/GY), int(h*(gy+1)/GY)
            x0, x1 = int(w*gx/GX), int(w*(gx+1)/GX)
            c = mask[y0:y1, x0:x1]
            if c.size:
                cells.append(((c.sum() / mask.size) * 100, gx, gy, (c.mean() * 100)))
    cells.sort(reverse=True)
    # 色相分布
    hue = {}
    ys, xs = np.where(mask)
    if len(ys):
        import colorsys
        sub = a[ys, xs]
        # 向量化近似色相
        rr, gg, bb = sub[:,0].astype(float), sub[:,1].astype(float), sub[:,2].astype(float)
        m2 = sub.max(axis=1).astype(float); mn2 = sub.min(axis=1).astype(float); d = (m2 - mn2); d[d == 0] = 1
        hh = np.zeros(len(sub))
        m1 = (m2 == rr); hh[m1] = ((gg[m1]-bb[m1])/d[m1]) % 6
        m2m = (m2 == gg) & (~m1); hh[m2m] = ((bb[m2m]-rr[m2m])/d[m2m]) + 2
        m3 = (~m1) & (~m2m); hh[m3] = ((rr[m3]-gg[m3])/d[m3]) + 4
        hh = (hh * 60) % 360
        bins = {}
        for code, name in [(0,'红'),(15,'橙'),(40,'黄'),(70,'绿'),(160,'青'),(195,'蓝'),(255,'紫'),(290,'品红'),(340,'红')]:
            pass
        # 简单分桶
        edges = [0,15,40,70,160,195,255,290,340,361]
        labels = ['红','橙','黄','绿','青','蓝','紫','品红','红']
        for k in range(9):
            c = ((hh >= edges[k]) & (hh < edges[k+1])).sum()
            if c: hue[labels[k]] = hue.get(labels[k], 0) + int(c)
    tot = max(1, len(ys))
    hue_pct = {k: round(v/tot*100, 1) for k, v in sorted(hue.items(), key=lambda kv: -kv[1])}
    flag = '✗ 超硬限' if ratio > MX else ('△ 超软指标线' if ratio > SOFT else '✓')
    if ratio > MX: anyred = True
    print(f"{f}")
    print(f"  彩色占比 {ratio:.2f}%  {flag}（硬限 {MX}% / 软指标 {SOFT}%）  尺寸 {w}×{h}")
    print(f"  最集中格子（占总像素% / 格内彩色率）：" + '  '.join(f"({gx},{gy}) {p:.2f}%/{r_:.0f}%" for p, gx, gy, r_ in cells[:6]))
    print(f"  色相分布：{hue_pct}")
    report.append({'file': f, 'size': [w, h], 'ratio': round(ratio, 2), 'cells': [{'gx': gx, 'gy': gy, 'pct': round(p, 2), 'cell_ratio': round(r_, 1)} for p, gx, gy, r_ in cells[:8]], 'hue': hue_pct})
if kw.get('json'):
    json.dump(report, open(kw['json'], 'w'), ensure_ascii=False, indent=1)
sys.exit(1 if anyred else 0)
