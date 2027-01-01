#!/usr/bin/env node
// 轴线集合与"新增线"闸（v1.4.0）
// 用法：
//   node axis_lines.mjs --preview <示例目录> [--width 1440] [--blocks "<css selector>"] --save base.json
//   node axis_lines.mjs --url http://127.0.0.1:8787/ --width 1440 --blocks "<css>" --baseline base.json
// 做两件事：
//   1) 把所有可见模块块的 left/right（X 线）与 top/bottom（Y 线）聚成线集（±1.5px 视为同一条线），打印出来；
//   2) 给了 --baseline 时，检查本次每条边是否落在基线线集的 ±1.5px 内——不在就是"新增线"，退出码 1。
// 不覆盖：卡片内部槽位（那是 D8 / 组件规范）；线的"对不对"（那是人看 P2 的线集该不该在这）。
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const PREVIEW = argOf('--preview', '');
const URL_ARG = argOf('--url', '');
const WIDTH = Number(argOf('--width', 1440));
const HEIGHT = Number(argOf('--height', 900));
const BLOCKS = argOf('--blocks', '[data-block], .panel, .card, .hero, .data-panel, main > section, .grid > *');
const SAVE = argOf('--save', '');
const BASELINE = argOf('--baseline', '');
const JSON_OUT = argOf('--json', '');
const TOL = Number(argOf('--tol', 1.5));
if (!PREVIEW && !URL_ARG) { console.error('缺少 --preview <目录> 或 --url <地址>'); process.exit(2); }
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!fs.existsSync(CHROME)) { console.error('找不到 Chrome：' + CHROME); process.exit(3); }

let srv = null, url = URL_ARG;
if (PREVIEW) {
  const dir = path.resolve(PREVIEW);
  if (!fs.existsSync(path.join(dir, 'index.html'))) { console.error('目录里没有 index.html：' + dir); process.exit(2); }
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
  srv = http.createServer((req, res) => {
    const u = decodeURIComponent((req.url || '/').split('?')[0]);
    const fp = path.join(dir, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
    if (!fp.startsWith(dir) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${srv.address().port}/index.html`;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const prof = fs.mkdtempSync('/tmp/axl_');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-proxy-server', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let cdp = 0;
for (let i = 0; i < 80; i++) { await sleep(250); const pf = path.join(prof, 'DevToolsActivePort'); if (fs.existsSync(pf)) { cdp = Number(fs.readFileSync(pf, 'utf8').split('\n')[0]); if (cdp) break; } }
if (!cdp) { console.error('Chrome 启动超时'); process.exit(3); }
let list;
for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${cdp}/json`); list = await r.json(); if (list?.length) break; } catch {} await sleep(250); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(2200);

const expr = `(() => {
  const sel = ${JSON.stringify(BLOCKS)};
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width >= 120 && r.height >= 36 && s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05; };
  const seen = new Set();
  const blocks = [];
  for (const e of document.querySelectorAll(sel)) {
    if (!vis(e) || seen.has(e)) continue;
    seen.add(e);
    const b = e.getBoundingClientRect();
    blocks.push({ tag: e.tagName.toLowerCase(), cls: String(e.className || '').slice(0, 40), x: Math.round(b.left), r: Math.round(b.right), y: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) });
  }
  return { vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, blocks };
})()`;
const res = await send('Runtime.evaluate', { returnByValue: true, expression: expr });
const m = res.result.result.value;
if (!m || !m.blocks) { console.error('量测失败：' + JSON.stringify(res).slice(0, 400)); process.exit(3); }
ws.close(); chrome.kill('SIGKILL'); if (srv) srv.close();

const cluster = vals => {
  const s = [...vals].sort((a, b) => a - b), out = [];
  for (const v of s) { const last = out[out.length - 1]; if (last && Math.abs(v - last.v) <= TOL) { last.n++; last.v = Math.round(((last.v * (last.n - 1) + v) / last.n) * 10) / 10; } else out.push({ v, n: 1 }); }
  return out;
};
const xLines = cluster(m.blocks.flatMap(b => [b.x, b.r]));
const yLines = cluster(m.blocks.flatMap(b => [b.y, b.b]));
const fmt = ls => ls.map(l => `${Math.round(l.v)}×${l.n}`).join('  ');

console.log(`轴线量测（${WIDTH}px）· 块 ${m.blocks.length} 个 · 横向溢出 ${Math.max(0, m.sw - m.vw)}px`);
console.log(`  X 线（左/右边缘，值×出现次数）：${fmt(xLines)}`);
console.log(`  Y 线（上/下边缘，值×出现次数）：${fmt(yLines)}`);

let reds = [];
if (BASELINE && fs.existsSync(BASELINE)) {
  const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  const near = (v, arr) => arr.some(b => Math.abs(b - v) <= TOL);
  for (const b of m.blocks) {
    for (const [k, lab] of [['x', '左'], ['r', '右']]) if (!near(b[k], base.x)) reds.push(`块 ${b.cls || b.tag} ${lab}缘 ${b[k]} 不在基线 X 线集内`);
    for (const [k, lab] of [['y', '上'], ['b', '下']]) if (!near(b[k], base.y)) reds.push(`块 ${b.cls || b.tag} ${lab}缘 ${b[k]} 不在基线 Y 线集内`);
  }
  console.log(reds.length ? `  ✗ 新增线 ${reds.length} 条：` : '  ✓ 无新增线（所有边缘落在基线线集 ±' + TOL + 'px 内）');
  reds.slice(0, 30).forEach(r => console.log('    - ' + r));
}
if (SAVE) fs.writeFileSync(SAVE, JSON.stringify({ width: WIDTH, x: xLines.map(l => Math.round(l.v * 10) / 10), y: yLines.map(l => Math.round(l.v * 10) / 10), blocks: m.blocks }, null, 1));
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ width: WIDTH, x: xLines, y: yLines, reds, blocks: m.blocks }, null, 1));
process.exit(reds.length ? 1 : 0);
