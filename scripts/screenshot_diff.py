#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""视觉回归截图对比（C12/C15）。
用法：python3 Skills/kb-designer/scripts/screenshot_diff.py <baseline.png> <current.png> [--out diff.png] [--threshold 0.01]
同一视口/主题/数据快照才可比较；返回码 1 表示差异像素比例超过阈值。默认阈值 0.2%：实测 v15 同版重截因持续动效噪声约 0.04%，只改强调色约 0.64%，1% 会漏掉后者。
"""
import argparse
import sys
from pathlib import Path

try:
    from PIL import Image, ImageChops
except Exception as e:  # pragma: no cover
    print("需要 Pillow：%s" % e)
    sys.exit(2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("baseline")
    ap.add_argument("current")
    ap.add_argument("--out", default="")
    ap.add_argument("--threshold", type=float, default=0.002)
    args = ap.parse_args()
    a = Image.open(args.baseline).convert("RGB")
    b = Image.open(args.current).convert("RGB")
    if a.size != b.size:
        print("RED 尺寸不一致：baseline=%s current=%s" % (a.size, b.size))
        return 1
    diff = ImageChops.difference(a, b)
    # 每像素只要有任一通道差 > 3 就记为变化，过滤压缩/抗锯齿噪声
    gray = diff.convert("L").point(lambda v: 255 if v > 3 else 0)
    changed = gray.histogram()[255]
    total = a.size[0] * a.size[1]
    ratio = changed / float(total)
    if args.out:
        canvas = Image.new("RGB", a.size)
        canvas.paste(a)
        canvas.paste(b, mask=gray)
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        canvas.save(args.out)
    ok = ratio <= args.threshold
    print("%s 差异像素 %.3f%%（阈值 %.3f%%）｜尺寸 %dx%d" % ("PASS" if ok else "RED", ratio * 100, args.threshold * 100, a.size[0], a.size[1]))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())