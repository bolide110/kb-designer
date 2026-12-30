#!/usr/bin/env node
// A11 模块共线与数据主位闸：同排面板顶底共线、左右列宽一致、数据总览在首屏主位且整行铺开。
// 用法：node grid_alignment.mjs --preview <示例目录> [--width 1600] [--json out.json]
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';

const args = process.argv.slice(2);
const getArg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const dir = path.resolve(getArg('--preview', '.'));
const width = Number(getArg('--width', '1600'));
const height = Number(getArg('--height', '1200'));
const jsonOut = getArg('--json', '');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const fp = path.join(dir, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': fp.endsWith('.js') ? 'application/javascript' : 'text/html' });
  res.end(fs.readFileSync(fp));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const prof = fs.mkdtempSync('/tmp/ga_');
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
await sleep(1800);

const expr = `(()=>{
  const r = el => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; };
  const panels = [...document.querySelectorAll('.grid > .panel')].map(el => ({ cls: el.className, ...r(el) }));
  const tally = [...document.querySelectorAll('.dom-row .dom .c')].map(el => Math.round(el.getBoundingClientRect().right));
  const data = document.querySelector('.data-panel');
  const grid = document.querySelector('.grid');
  const scroll = document.querySelector('.scroll');
  const cs = scroll ? getComputedStyle(scroll) : null;
  const innerW = scroll ? scroll.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0) : 0;
  return {
    vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
    desktop: window.innerWidth > 980,
    scroll: scroll ? { ...r(scroll), innerW: Math.round(innerW) } : null,
    grid: grid ? r(grid) : null,
    data: data ? { ...r(data), top: data.getBoundingClientRect().top } : null,
    dataFirst: !!(data && grid && data.getBoundingClientRect().bottom <= grid.getBoundingClientRect().top + 1),
    panels,
    tally
  };
})()`;
const res = await send('Runtime.evaluate', { returnByValue: true, expression: expr });
const m = res.result.result.value;
ws.close(); ch.kill(); srv.close();

const reds = [];
if (!m.data) reds.push('缺少 .data-panel 数据总览面板');
if (!m.grid) reds.push('缺少 .grid 模块区');
if (m.sw > m.vw + 1) reds.push(`横向溢出 ${m.sw - m.vw}px`);
if (m.data && m.scroll && m.data.w < m.scroll.innerW * 0.95) reds.push(`数据总览未整行铺开：${m.data.w}px < ${Math.round(m.scroll.innerW * 0.95)}px`);
if (m.data && !m.dataFirst) reds.push('数据总览不在模块区之前（未占首屏主位）');
if (m.desktop) {
  if (m.panels.length < 4) reds.push(`模块数不足 4：${m.panels.length}`);
  const rows = new Map();
  for (const p of m.panels) {
    const key = p.y;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(p);
  }
  for (const [y, row] of rows) {
    if (row.length === 1) continue;
    const bottoms = row.map(p => p.bottom);
    if (Math.max(...bottoms) - Math.min(...bottoms) > 2) reds.push(`同排模块底边不齐（y=${y}）：${bottoms.join('/')}`);
  }
  if (rows.size >= 2) {
    const ys = [...rows.keys()].sort((a, b) => a - b);
    const rowGap = ys[1] - ys[0];
    if (rowGap < 12) reds.push(`行间距过小：${rowGap}px`);
  }
  if (m.tally && m.tally.length > 1 && Math.max(...m.tally) - Math.min(...m.tally) > 1) {
    reds.push(`工作域待办数右边界未上下对齐：${m.tally.join('/')}`);
  }
  const left = m.panels.filter(p => /task-panel|recent-panel/.test(p.cls));
  if (left.length === 2 && (Math.abs(left[0].x - left[1].x) > 1 || Math.abs(left[0].w - left[1].w) > 1)) {
    reds.push(`左列模块左右边不共线：x/w=${left[0].x}/${left[0].w} vs ${left[1].x}/${left[1].w}`);
  }
  const right = m.panels.filter(p => /market-panel|brief-panel/.test(p.cls));
  if (right.length === 2 && (Math.abs(right[0].x - right[1].x) > 1 || Math.abs(right[0].w - right[1].w) > 1)) {
    reds.push(`右列模块左右边不共线：x/w=${right[0].x}/${right[0].w} vs ${right[1].x}/${right[1].w}`);
  }
}
const out = { width, pass: reds.length === 0, reds, metrics: m };
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 2));
console.log(`${out.pass ? '通过' : '未通过'}：A11 模块共线与数据主位（${width}px）· 红项 ${reds.length}`);
for (const r of reds) console.log(`  - ${r}`);
if (m.data) console.log(`  数据总览 ${m.data.x},${m.data.y},${m.data.w},${m.data.h}；模块 ${m.panels.map(p => `${p.cls.split(' ').pop()}:${p.x},${p.y},${p.w},${p.h}`).join(' | ')}${m.tally ? `；待办数右边界 ${m.tally.join('/')}` : ''}`);
process.exit(out.pass ? 0 : 1);