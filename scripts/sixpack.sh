#!/usr/bin/env bash
# 六件套一条命令 (2027-01-01): 交付前把 kb-designer 六道闸一次跑完
# 用法: bash scripts/sixpack.sh <preview_dir_with_index.html> <live_url>
# 退出码: 0 全过 / 1 有红项 / 2 用法错
PREVIEW="$1"
URL="$2"
EXCEPT="${3:-}"   # 可选：逗号分隔的已登记例外选择器，会在审衡结论里逐条写原因
if [ -z "$PREVIEW" ] || [ -z "$URL" ]; then
  echo "usage: bash scripts/sixpack.sh <preview_dir> <live_url>"
  exit 2
fi
DIR="$(cd "$(dirname "$0")" && pwd)"
FAIL=0
STEP=0

check() {
  STEP=$((STEP+1))
  TITLE="$1"
  shift
  OUT="$("$@" 2>&1)"
  CODE=$?
  if [ $CODE -ne 0 ]; then
    FAIL=1
    echo "[RED] $TITLE"
    printf '%s\n' "$OUT" | grep '^\s*- ' | head -12 | sed 's/^/   /'
  else
    echo "[OK ] $TITLE"
  fi
}

check "1 excellence_audit" bash -c "cd \"$PREVIEW\" && node \"$DIR/excellence_audit.mjs\""
check "2 visual_audit" node "$DIR/visual_audit.mjs" --preview "$PREVIEW"
check "3 theme_parity" node "$DIR/theme_parity.mjs" --preview "$PREVIEW"
check "4 theme_motif_audit" node "$DIR/theme_motif_audit.mjs" --preview "$PREVIEW"
if [ -n "$EXCEPT" ]; then
  check "5 layout_rhythm_audit" node "$DIR/layout_rhythm_audit.mjs" --preview "$PREVIEW" --width 1440 --except "$EXCEPT"
else
  check "5 layout_rhythm_audit" node "$DIR/layout_rhythm_audit.mjs" --preview "$PREVIEW" --width 1440
fi
check "6 grid_alignment" node "$DIR/grid_alignment.mjs" --preview "$PREVIEW"
check "7 a11y_audit" node "$DIR/a11y_audit.mjs" --url "$URL"

echo "----"
if [ $FAIL -eq 0 ]; then echo "SIXPACK PASS"; else echo "SIXPACK HAS RED - do not claim all-green"; fi
exit $FAIL
