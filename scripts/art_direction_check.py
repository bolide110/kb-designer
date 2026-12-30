#!/usr/bin/env python3
"""Art Direction Loop 作业包最低完整性检查。用法：art_direction_check.py <方向包目录>"""
import sys
from pathlib import Path

REQ = {
    "01_参考拆解卡.md": ["借什么", "不抄什么"],
    "02_设计意图卡.md": ["核心任务", "视觉主角", "次要信息", "信息密度", "表面层次", "色彩角色", "动效策略", "禁止项"],
    "03_三方向对比.md": ["方向 A", "方向 B", "方向 C"],
    "04_盲评记录.md": ["winner", "scores", "eliminate_reasons"],
    "05_截图找茬.md": ["第 1 轮", "第 2 轮", "top 3"],
}

def main():
    if len(sys.argv) != 2:
        print("用法：art_direction_check.py <方向包目录>")
        return 2
    root = Path(sys.argv[1])
    if not root.is_dir():
        print(f"FAIL 目录不存在：{root}")
        return 1
    problems = []
    for name, keys in REQ.items():
        p = root / name
        if not p.is_file() or p.stat().st_size < 120:
            problems.append(f"{name}：缺失或内容过短（<120 字节）")
            continue
        text = p.read_text(errors="ignore")
        miss = [k for k in keys if k not in text]
        if miss:
            problems.append(f"{name}：缺字段 {', '.join(miss)}")
    if problems:
        print("FAIL Art Direction 作业包未齐：")
        for x in problems:
            print(" -", x)
        return 1
    print("PASS Art Direction 作业包五项齐全，可进入实现/交付。")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
