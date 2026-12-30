#!/usr/bin/env node
// A9 主题布局一致闸：浅色与深色只许换色板，关键区域矩形必须逐项相等。
// 用法：node theme_parity.mjs --preview <示例目录> [--width 1600] [--json out.json]
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';

const args = process.argv.slice(2);
const getArg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const dir = path.resolve(getArg('--preview', '.'));
const width = Number(getArg('--width', '1600'));
const height = Number(getArg('--height', '900'));
const jsonOut = getArg('--json', '');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const selectors = ['.bar', '.acct', '.acct-hero', '.acct-gauge', '.acct-kpis', '.board', '.col, .grid>.panel', '.grid>.market-panel, .col-side>.panel:nth-of-type(2)', '.out4>div'];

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
const prof = fs.mkdtempSync('/tmp/tp_');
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

const rects = {};
for (const theme of ['light', 'dark']) {
  const expr = `(()=>{document.body.className='${theme}';const out={};for(const s of ${JSON.stringify(selectors)}){const e=document.querySelector(s);if(!e){out[s]=null;continue;}const r=e.getBoundingClientRect();out[s]=[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)];}return JSON.stringify(out);})()`;
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: expr });
  rects[theme] = JSON.parse(r.result.result.value);
}
ws.close(); ch.kill(); srv.close();

const diffs = [];
for (const s of selectors) {
  const a = rects.light[s], b = rects.dark[s];
  if (!a || !b || a.some((v, i) => v !== b[i])) diffs.push({ selector: s, light: a, dark: b });
}
const out = { width, selectors, light: rects.light, dark: rects.dark, diffs, pass: diffs.length === 0 };
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 2));
console.log(`${out.pass ? '通过' : '未通过'}：A9 主题布局一致（${width}px）· 差异 ${diffs.length} 项`);
if (!out.pass) for (const d of diffs) console.log(`  ${d.selector} light=${JSON.stringify(d.light)} dark=${JSON.stringify(d.dark)}`);
process.exit(out.pass ? 0 : 1);