#!/usr/bin/env python3
"""灰度稿 vs 成稿「结构差」对比 v1.4.0
用法：python3 stage_diff.py <灰度稿.png> <成稿.png> [--min 95] [--json out.json]

量什么：两张图各取灰度梯度（Sobel 幅值 > 40 视为边缘），统计
  · 结构一致率 = 两张边缘图互为 2px 邻域命中的比例（对称平均，0–100%）
  · 差异最大区域：按 12×8 网格列出边缘差最多的 5 格（"颜色把骨架带歪"的落点）
判红：一致率 < --min（默认 95%）
限制：只比"边缘在不在"，不判边缘该不该在（那是轴线/行带的事）；两图须同视口同尺寸，否则先报错。
"""
import sys
import numpy as np
from PIL import Image

files = []; kw = {}
i = 1
while i < len(sys.argv):
    a = sys.argv[i]
    if a == '--min': kw['min'] = float(sys.argv[i+1]); i += 2; continue
    if a == '--json': kw['json'] = sys.argv[i+1]; i += 2; continue
    files.append(a); i += 1
if len(files) < 2:
    print('用法: stage_diff.py <灰度稿.png> <成稿.png> [--min 95]'); sys.exit(2)
MIN = kw.get('min', 95.0)

def edges(path):
    im = Image.open(path).convert('L')
    a = np.asarray(im).astype(np.float32)
    gx = np.zeros_like(a); gy = np.zeros_like(a)
    gx[:, 1:-1] = a[:, 2:] - a[:, :-2]
    gy[1:-1, :] = a[2:, :] - a[:-2, :]
    return np.hypot(gx, gy) > 40, im.size

ea, sa = edges(files[0]); eb, sb = edges(files[1])
if sa != sb:
    print(f'✗ 两张图尺寸不同：{sa} vs {sb}，请用同视口同尺寸截图'); sys.exit(2)

def dilate(m, k=2):
    out = m.copy()
    for dy in range(-k, k+1):
        for dx in range(-k, k+1):
            if dx == 0 and dy == 0: continue
            sh = np.zeros_like(m)
            ys0, ys1 = max(0, dy), m.shape[0] + min(0, dy)
            xs0, xs1 = max(0, dx), m.shape[1] + min(0, dx)
            sh[ys0:ys1, xs0:xs1] = m[max(0, -dy):m.shape[0] - max(0, dy), max(0, -dx):m.shape[1] - max(0, dx)]
            out |= sh
    return out

da = dilate(ea); db = dilate(eb)
hit_a = (ea & db).sum() / max(1, ea.sum())      # 灰度稿的边有多少在成稿 2px 内含
hit_b = (eb & da).sum() / max(1, eb.sum())      # 成稿的边有多少在灰度稿 2px 内含
consensus = (hit_a + hit_b) / 2 * 100
print(f'{files[0]}  →  {files[1]}')
print(f'  灰度稿边缘 {int(ea.sum())} px，成稿保留率 {hit_a*100:.1f}%；成稿边缘 {int(eb.sum())} px，可回溯率 {hit_b*100:.1f}%')
print(f'  结构一致率 {consensus:.1f}%  ' + ('✓' if consensus >= MIN else f'✗ 低于 {MIN}%（颜色把骨架带歪了）'))

# 差异网格
h, w = ea.shape
diff = (ea ^ eb)
GX, GY = 12, 8
cells = []
for gy in range(GY):
    for gx in range(GX):
        y0, y1 = int(h*gy/GY), int(h*(gy+1)/GY); x0, x1 = int(w*gx/GX), int(w*(gx+1)/GX)
        cells.append((int(diff[y0:y1, x0:x1].sum()), gx, gy))
cells.sort(reverse=True)
print('  边缘差异最大区域（差异像素数 / 网格）: ' + '  '.join(f'({gx},{gy}) {c}' for c, gx, gy in cells[:5]))
if kw.get('json'):
    import json
    json.dump({'a': files[0], 'b': files[1], 'consensus': round(consensus, 1), 'hit_a': round(hit_a*100, 1), 'hit_b': round(hit_b*100, 1), 'cells': cells[:8]}, open(kw['json'], 'w'), ensure_ascii=False, indent=1)
sys.exit(0 if consensus >= MIN else 1)
