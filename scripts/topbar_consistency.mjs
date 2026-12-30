#!/usr/bin/env node
// A10 顶栏控件家族一致闸：4 个状态块同宽同高同圆角同表面同边框；操作按钮同高同圆角同表面同边框。
// 用法：node topbar_consistency.mjs --preview <示例目录> [--width 1600]
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';

const args = process.argv.slice(2);
const getArg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const dir = path.resolve(getArg('--preview', '.'));
const width = Number(getArg('--width', '1600'));
const height = Number(getArg('--height', '900'));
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
const prof = fs.mkdtempSync('/tmp/tc_');
const ch = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-proxy-server', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let cdp;
for (let i = 0; i < 80; i++) { await sleep(250); const pf = path.join(prof, 'DevToolsActivePort'); if (fs.existsSync(pf)) { cdp = Number(fs.readFileSync(pf, 'utf8').split('\n')[0]); if (cdp) break; } }
let list;
for (let i = 0; i < 30; i++) { try { const r = await fetch(`http://127.0.0.1:${cdp}/json`); list = await r.json(); if (list?.length) break; } catch {} await sleep(300); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
await sleep(1800);

const expr = `(()=>{const g=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {w:Math.round(r.width),h:Math.round(r.height),rad:c.borderRadius,bg:c.backgroundColor,bd:c.borderColor};};const pick=s=>[...document.querySelectorAll(s)].filter(e=>e.getBoundingClientRect().width>0).map(e=>({cls:e.className,...g(e)}));return JSON.stringify({status:[...document.querySelectorAll('.bar .sc'),...document.querySelectorAll('.bar .conn.ds')].filter(e=>e.getBoundingClientRect().width>0).map(e=>({cls:e.className,...g(e)})),actions:pick('.bar .thm,.bar .srch,.bar .rld,.bar .hlp')});})()`;
const r = await send('Runtime.evaluate', { returnByValue: true, expression: expr });
const data = JSON.parse(r.result.result.value);
ws.close(); ch.kill(); srv.close();

const same = (arr, keys) => arr.every(x => keys.every(k => x[k] === arr[0][k]));
const failures = [];
if (data.status.length >= 2 && !same(data.status, ['w', 'h', 'rad', 'bg', 'bd'])) failures.push({ group: '状态块', detail: data.status });
if (data.actions.length >= 2 && !same(data.actions, ['h', 'rad', 'bg', 'bd'])) failures.push({ group: '操作按钮', detail: data.actions });
const out = { width, pass: failures.length === 0, status: data.status, actions: data.actions, failures };
const jsonOut = getArg('--json', '');
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 2));
console.log(`${out.pass ? '通过' : '未通过'}：A10 顶栏控件家族一致（${width}px）· 不一致 ${failures.length} 组`);
if (!out.pass) for (const f of failures) console.log(`  ${f.group}: ${JSON.stringify(f.detail)}`);
process.exit(out.pass ? 0 : 1);