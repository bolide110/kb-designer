#!/usr/bin/env node
// A18 布局节奏闸（2027-01-01 新增）：行距、块间距、版块内边距、装饰构图区几何与安全边距。
// 起因：v18/v19 只看「内边距/间距是否 4px 倍数」这类 token 数字，没量行距与版面配比，
// 把侧栏插画区从 258 压到 226 还手改木牌 top → 挂绳被裁、印章贴边。用户原话「设计不看行间距，这是个大问题」。
// 用法：node layout_rhythm_audit.mjs --preview <示例目录(含 index.html)> [--width 1440] [--height 900] [--json out.json]
//   [--art-min 250] [--tag-top 22] [--tag-bottom 20] [--tag-right 8] [--page-gap 24] [--col-gap 12]
// 阈值口径：A18-1 行高比、A18-2 档结构（档数/档差）、A18-3 内边距一致、A18-5 不许裁、A18-6 净空、A18-7/8 轴线
//   都是跨项目判据；--art-min/--tag-*/--page-gap/--col-gap 是项目取值，默认值= v15 看板登记值，换项目必须覆盖。
// 退出码：0 通过；1 红项；2 用法错。
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';

const args = process.argv.slice(2);
const getArg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const dir = path.resolve(getArg('--preview', '.'));
const width = Number(getArg('--width', '1440'));
const height = Number(getArg('--height', '900'));
const jsonOut = getArg('--json', '');
if (!fs.existsSync(path.join(dir, 'index.html'))) { console.error('找不到 index.html：' + dir); process.exit(2); }
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const fp = path.join(dir, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
  const ct = fp.endsWith('.js') || fp.endsWith('.mjs') ? 'application/javascript' : fp.endsWith('.css') ? 'text/css' : fp.endsWith('.json') ? 'application/json' : 'text/html';
  res.writeHead(200, { 'Content-Type': ct });
  res.end(fs.readFileSync(fp));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const prof = fs.mkdtempSync('/tmp/lr_');
const ch = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-proxy-server', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let cdp;
for (let i = 0; i < 80; i++) {
  await sleep(250);
  const pf = path.join(prof, 'DevToolsActivePort');
  if (fs.existsSync(pf)) { cdp = Number(fs.readFileSync(pf, 'utf8').split('\n')[0]); if (cdp) break; }
}
let list;
for (let i = 0; i < 30; i++) {
  try { const r = await fetch(`http://127.0.0.1:${cdp}/json`); list = await r.json(); if (list?.length) break; } catch {}
  await sleep(300);
}
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
await sleep(2600);

const expr = `(()=>{
  const vis = el => { const b = el.getBoundingClientRect(); const c = getComputedStyle(el); return b.width > 0 && b.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const R = el => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
  // 1) 行距：叶子文本行高 / 字号
  const lh = [];
  document.querySelectorAll('body *').forEach(el => {
    if (!vis(el) || el.children.length) return;
    const t = (el.textContent || '').trim(); if (!t) return;
    const c = getComputedStyle(el); const fsz = parseFloat(c.fontSize) || 0;
    if (fsz < 10) return;
    // 行距只对「真的会折行」的文本有意义：用 Range 量行盒数，单行标签/数字/按钮不判
    const rg = document.createRange(); rg.selectNodeContents(el);
    if (rg.getClientRects().length < 2) return;
    const l = c.lineHeight === 'normal' ? 0 : parseFloat(c.lineHeight);
    if (l > 0) lh.push({ sel: (el.className && String(el.className).split(' ')[0]) || el.tagName, fs: +fsz.toFixed(1), lh: +l.toFixed(1), ratio: +(l / fsz).toFixed(2), txt: t.slice(0, 14) });
  });
  // 2) 主区纵向节奏：.scroll 下直接子块之间的间距
  const sc = document.querySelector('.scroll');
  const blocks = sc ? [...sc.children].filter(vis).map(el => ({ cls: String(el.className || el.tagName).split(' ')[0], ...R(el) })).sort((a, b) => a.top - b.top) : [];
  const gaps = [];
  for (let i = 1; i < blocks.length; i++) gaps.push({ between: blocks[i - 1].cls + '→' + blocks[i].cls, gap: blocks[i].top - blocks[i - 1].bottom });
  // 3) 同类卡片内边距是否一致
  const padsByClass = {};
  document.querySelectorAll('.panel, .hero-card, .focus-card, .chart-box, .out4 > div').forEach(el => {
    if (!vis(el)) return;
    const c = getComputedStyle(el); const k = String(el.className).split(' ').slice(0, 2).join('.');
    padsByClass[k] = padsByClass[k] || new Set();
    padsByClass[k].add([c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(v => Math.round(parseFloat(v))).join(' '));
  });
  const pads = Object.fromEntries(Object.entries(padsByClass).map(([k, v]) => [k, [...v]]));
  // 4) 装饰构图区（侧栏插画）几何与安全边距
  const art = document.querySelector('.side-art'); const tag = document.querySelector('.side-art .diary-tag');
  const svg = document.querySelector('.side-art svg');
  let deco = null;
  if (art && vis(art)) {
    const a = R(art); const d = { art: a, tag: tag && vis(tag) ? R(tag) : null, svg: svg && vis(svg) ? R(svg) : null };
    if (d.tag) { d.clearTop = d.tag.top - a.top; d.clearBottom = a.bottom - d.tag.bottom; d.clearRight = a.right - d.tag.right; }
    const side = document.querySelector('.side');
    d.sideH = side ? Math.round(side.getBoundingClientRect().height) : null;
    d.sideScroll = side ? side.scrollHeight : null;
    deco = d;
  }
  // 5) 内容被裁：容器 overflow hidden 且内容比容器高（用裁切换一屏 = 假紧凑）；只查成块容器（高 ≥60），单行省略号标签不判
  const clipped = [];
  document.querySelectorAll('body *').forEach(el => {
    if (el === document.body || el === document.documentElement || !vis(el)) return;
    const c = getComputedStyle(el); if (c.overflowY !== 'hidden' && c.overflowY !== 'clip') return;
    if (el.clientHeight < 60) return;
    const over = el.scrollHeight - el.clientHeight; if (over <= 4) return;
    const t = (el.textContent || '').trim(); if (!t) return;
    clipped.push({ sel: (el.id ? '#' + el.id : '') + (String(el.className || '').split(' ')[0] ? '.' + String(el.className).split(' ')[0] : ''), over, txt: t.slice(0, 16) });
  });
  // 6) 装饰带贴字：页头 ::after 装饰带与头部文字/控件的净空
  let band = null; const mh = document.querySelector('.main-head');
  if (mh && vis(mh)) {
    const cs = getComputedStyle(mh, '::after');
    if (cs.content && cs.content !== 'none' && cs.position === 'absolute' && parseFloat(cs.height) > 0 && cs.width !== 'auto') {
      const b = mh.getBoundingClientRect(); const bh = parseFloat(cs.height); const bandTop = b.bottom - bh;
      let maxB = -1e9;
      mh.querySelectorAll('h1,p,button,input,.mh-left,.mh-right').forEach(e => {
        if (!vis(e)) return; const isField = e.tagName === 'INPUT'; if (!(String(e.textContent || '').trim() || isField)) return;
        maxB = Math.max(maxB, e.getBoundingClientRect().bottom);
      });
      if (maxB > -1e9) band = { h: bh, bandTop: Math.round(bandTop), textBottom: Math.round(maxB), gap: Math.round(bandTop - maxB) };
    }
  }
  // 7) 横向轴线（X 轴）：侧栏右缘 → 内容左缘的栏距、双列列距、两列是否贴住内容左右缘、卡片内左右边距是否统一
  let axes = null;
  const sideEl = document.querySelector('.side');
  if (sideEl && vis(sideEl) && sc) {
    const sb = sideEl.getBoundingClientRect(); const cs2 = getComputedStyle(sc);
    const padL = parseFloat(cs2.paddingLeft) || 0, padR = parseFloat(cs2.paddingRight) || 0;
    const scr0 = sc.getBoundingClientRect();
    const innerL = scr0.left + sc.clientLeft + padL;
    const innerR = scr0.left + sc.clientLeft + sc.clientWidth - padR;
    const a = { sideRight: Math.round(sb.right), padLeft: Math.round(padL), padRight: Math.round(padR), innerLeft: Math.round(innerL), innerRight: Math.round(innerR) };
    const grid = document.querySelector('.grid');
    if (grid && vis(grid)) {
      const kids = [...grid.children].filter(vis).map(el => el.getBoundingClientRect()).filter(r => r.width > 1);
      if (kids.length > 1) {
        const lefts = [...new Set(kids.map(r => Math.round(r.left)))].sort((x, y) => x - y);
        const rights = [...new Set(kids.map(r => Math.round(r.right)))].sort((x, y) => x - y);
        const wide = kids.slice().sort((x, y) => y.width - x.width)[0];
        a.cols = lefts; a.colRight = rights[rights.length - 1];
        a.gutter = lefts.length > 1 ? Math.round(lefts[1] - wide.right) : null;
        a.colLeftGap = Math.round(lefts[0] - innerL);
        a.colRightGap = Math.round(innerR - rights[rights.length - 1]);
      }
    }
    // 卡片内左右边距是否统一
    const padSet = new Set();
    document.querySelectorAll('.panel').forEach(el => {
      if (!vis(el)) return;
      const c = getComputedStyle(el); padSet.add(Math.round(parseFloat(c.paddingLeft)) + '/' + Math.round(parseFloat(c.paddingRight)));
    });
    a.panelPadLR = [...padSet];
    axes = a;
  }
  // 8) 基线组：标了同一个 data-baseline 的并排文本，必须共用一条基线（同一根横线上的字）
  const ctx2 = document.createElement('canvas').getContext('2d');
  const baselineOf = (el) => {
    const c = getComputedStyle(el); const fs = parseFloat(c.fontSize) || 12;
    const lhv = c.lineHeight === 'normal' ? fs * 1.2 : parseFloat(c.lineHeight);
    ctx2.font = (c.fontStyle || 'normal') + ' ' + (c.fontWeight || '400') + ' ' + fs + 'px ' + c.fontFamily;
    const mt = ctx2.measureText('Hg');
    const asc = mt.fontBoundingBoxAscent || fs * 0.78, desc = mt.fontBoundingBoxDescent || fs * 0.22;
    const b = el.getBoundingClientRect();
    return +(b.top + (lhv - (asc + desc)) / 2 + asc).toFixed(2);
  };
  const bgroups = {};
  document.querySelectorAll('[data-baseline]').forEach(el => {
    if (!vis(el)) return;
    const k = el.getAttribute('data-baseline');
    (bgroups[k] = bgroups[k] || []).push({ t: (el.textContent || '').trim().slice(0, 12), b: baselineOf(el) });
  });
  const baselines = Object.entries(bgroups)
    .map(([k, v]) => ({ key: k, items: v, spread: +(Math.max(...v.map(x => x.b)) - Math.min(...v.map(x => x.b))).toFixed(2) }))
    .filter(g => g.items.length > 1);
  return { axes, baselines, vw: document.documentElement.clientWidth, lh, gaps, pads, deco, clipped, band, scrollH: sc ? Math.round(sc.scrollHeight) : null, scrollClient: sc ? sc.clientHeight : null };
})()`;
const res = await send('Runtime.evaluate', { returnByValue: true, expression: expr });
const m = res.result.result.value;
ws.close(); ch.kill(); srv.close();

const reds = [];
const warns = [];
// 阈值参数：默认值取自 v15 看板《设计规则》登记值（references/project-values.md），换项目必须用参数覆盖
const ART_MIN = Number(getArg('--art-min', 250));      // 侧栏插画区最小高度
const TAG_TOP = Number(getArg('--tag-top', 22));       // 木牌上净空
const TAG_BOTTOM = Number(getArg('--tag-bottom', 20)); // 木牌下净空
const TAG_RIGHT = Number(getArg('--tag-right', 8));    // 木牌右净空
const PAGE_GAP = Number(getArg('--page-gap', 24));     // 内容左右栏距
const COL_GAP = Number(getArg('--col-gap', 12));       // 双列列距

// A18-1 行距：只量会折行的多行文本（Range 行盒数 ≥2），行高比必须落在 1.30–1.90；单行标签/数字/按钮不判
const bad = m.lh.filter(x => x.ratio < 1.3 || x.ratio > 1.9);
if (bad.length) {
  const sample = bad.slice(0, 5).map(x => `${x.sel}(${x.fs}/${x.lh}=${x.ratio})`).join('、');
  reds.push(`多行文本行距越界 ${bad.length} 处（允许 1.30–1.90）：${sample}${bad.length > 5 ? ' …' : ''}`);
}
const ratios = [...new Set(m.lh.map(x => x.ratio))].sort((a, b) => a - b);
if (ratios.length > 5) warns.push(`行高比档位偏多：${ratios.length} 档（${ratios.join('/')}），建议收在 3–4 档`);

// A18-2 主区纵向节奏：判的是「档结构」不是固定阶梯——档数 2–4、相邻档差 ≥3px、最小档 ≥4px。
// 具体数值由 references/layout-derivation.md D3 推导后登记进项目取值表，脚本不认某个数，只认档差能不能读出层级。
const gapVals = m.gaps.filter(g => g.gap > 0).map(g => g.gap);
for (const g of m.gaps) if (g.gap < 0) reds.push(`主区块重叠：${g.between} 间距 ${g.gap}px`);
const gapTiers = [...new Set(gapVals)].sort((a, b) => a - b);
if (gapTiers.length === 1) {
  warns.push(`主区块间距只有一档（${gapTiers[0]}px）：分组信息被抹掉，按 D3 补一个松档；若整页本就是单带，登记为例外`);
} else if (gapTiers.length > 4) {
  warns.push(`间距档数 ${gapTiers.length} 档（${gapTiers.join('/')}），超过 4 档层级读不出主次`);
}
for (let i = 1; i < gapTiers.length; i++) {
  const d = gapTiers[i] - gapTiers[i - 1];
  if (d < 3) reds.push(`相邻间距档差 ${d}px（${gapTiers[i - 1]}→${gapTiers[i]}）< 3px，人眼分不出层级，等于没分档`);
}
if (gapTiers.length && gapTiers[0] < 4) warns.push(`最小间距档 ${gapTiers[0]}px < 4px，密到没有呼吸`);

// A18-3 同类卡片内边距一致
for (const [k, v] of Object.entries(m.pads)) {
  if (v.length > 1) reds.push(`同类卡片内边距不一致：${k} → ${v.join(' | ')}`);
}

// A18-4 装饰构图区：不得被压缩，装饰件必须有安全边距（挂绳/钉子净空）
if (m.deco) {
  const d = m.deco;
  if (width >= 1181 && d.art.h < ART_MIN) reds.push(`侧栏插画区被压缩到 ${d.art.h}px（≥1181 宽下不得低于 ${ART_MIN}px，阈值取自项目取值表）`);
  if (d.tag) {
    if (d.clearTop < TAG_TOP) reds.push(`木牌上净空 ${d.clearTop}px < ${TAG_TOP}px（挂绳与钉子会被裁）`);
    if (d.clearBottom < TAG_BOTTOM) reds.push(`木牌下净空 ${d.clearBottom}px < ${TAG_BOTTOM}px（会压住下方印章/元件）`);
    if (d.clearRight < TAG_RIGHT) reds.push(`木牌右净空 ${d.clearRight}px < ${TAG_RIGHT}px（贴边）`);
  }
  if (d.sideScroll - d.sideH > 1) reds.push(`侧栏内容溢出 ${d.sideScroll - d.sideH}px（塞新块挤坏了构图）`);
}

// A18-5 内容被裁：成块容器用 overflow hidden 裁掉内容（列表/持仓/任务被截半行）
const EXCEPT = (() => {
  const i = args.indexOf('--except');
  return i >= 0 && args[i + 1] ? args[i + 1].split(',').map(s => s.trim()).filter(Boolean) : [];
})();
const isExcept = (sel) => EXCEPT.some(e => sel === e || sel.startsWith(e.replace(/\.[\w-]+$/, '.')));
for (const c of (m.clipped || [])) {
  const msg = `内容被裁：${c.sel} 溢出 ${c.over}px 被隐藏（应内部滚动或按内容定高，不许用裁切换一屏）「${c.txt}」`;
  if (isExcept(c.sel)) warns.push(`已登记例外（须在审衡结论写明原因与该例外管的是装饰层还是内容）：${msg}`);
  else reds.push(msg);
}

// A18-7 横向轴线：栏距 24、列距 12、两列贴住内容左右缘、卡片左右内边距统一
if (m.axes) {
  const a = m.axes;
  if (a.padLeft !== a.padRight && Math.abs(a.padLeft - a.padRight) > 0) warns.push(`主内容左右栏距不等：左 ${a.padLeft}px / 右 ${a.padRight}px（滚动条占位时允许差 1 个滚动条宽度）`);
  if (a.padLeft !== PAGE_GAP && a.padLeft !== 16) reds.push(`主内容左栏距 ${a.padLeft}px 不在轴线（桌面 ${PAGE_GAP} / 手机 16，阈值取自项目取值表）`);
  if (a.colLeftGap !== null && Math.abs(a.colLeftGap) > 1) reds.push(`左列没贴住内容左缘：差 ${a.colLeftGap}px`);
  if (a.colRightGap !== null && Math.abs(a.colRightGap) > 1) reds.push(`右列没贴住内容右缘：差 ${a.colRightGap}px`);
  if (a.gutter !== null && a.gutter !== COL_GAP && a.gutter !== PAGE_GAP) reds.push(`双列列距 ${a.gutter}px 不在轴线（应为 ${COL_GAP} 或 ${PAGE_GAP}，阈值取自项目取值表）`);
  if (a.panelPadLR && a.panelPadLR.length > 1) reds.push(`卡片左右内边距不统一：${a.panelPadLR.join(' | ')}`);
}

// A18-8 基线组：标了同一个 data-baseline 的并排文本，基线差必须 ≤1px
for (const g of (m.baselines || [])) {
  if (g.spread > 1) reds.push(`并排文字不在一条基线上（data-baseline="${g.key}" 最大差 ${g.spread}px）：` + g.items.map(x => `${x.t}@${x.b}`).join(' / '));
}

// A18-6 装饰带贴字：页头装饰带与文字净空 ≥8px
if (m.band && m.band.gap < 8) reds.push(`页头装饰带贴字：带顶 ${m.band.bandTop}px，文字底 ${m.band.textBottom}px，净空仅 ${m.band.gap}px（须 ≥8px）`);

const out = { width, height, pass: reds.length === 0, reds, warns, metrics: { lineHeightRatios: ratios, lineHeightCount: m.lh.length, gaps: m.gaps, pads: m.pads, deco: m.deco, clipped: m.clipped, band: m.band, scrollH: m.scrollH, scrollClient: m.scrollClient } };
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 2));
console.log(`${out.pass ? '通过' : '未通过'}：A18 布局节奏（行距 / 块间距 / 内边距 / 装饰构图区）（${width}×${height}）· 红项 ${reds.length}`);
for (const r of reds) console.log(`  - ${r}`);
for (const w of warns) console.log(`  · 提示：${w}`);
console.log(`  多行文本行高比档位 ${ratios.join('/') || '—'}（${m.lh.length} 个多行节点）；块间距 ${m.gaps.map(g => g.gap).join('/') || '—'}${m.deco ? `；插画区 ${m.deco.art.w}×${m.deco.art.h}，木牌净空 上${m.deco.clearTop}/下${m.deco.clearBottom}/右${m.deco.clearRight}` : ''}${m.band ? `；页头带净空 ${m.band.gap}px` : ''}`);
process.exit(out.pass ? 0 : 1);
