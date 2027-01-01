#!/usr/bin/env node
// 无障碍自动实测（axe-core 4.10.2 + 键盘焦点走查 + Accessibility 树）
// 用法：node Skills/kb-designer/scripts/a11y_audit.mjs --url http://127.0.0.1:8787/ [--width 1440]
//       node Skills/kb-designer/scripts/a11y_audit.mjs --file /abs/path/page.html
// 输出：axe violations + Tab 顺序/焦点可见性；有 critical/serious 或焦点不可见退出 1。
// 边界：不是真实读屏器（VoiceOver/NVDA）听读测试；真实读屏器行为仍需人工或真机确认。
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const getArg = (k, d = '') => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
let target = getArg('--url', '');
const file = getArg('--file', '');
const width = Number(getArg('--width', '1440'));
const height = Number(getArg('--height', '900'));
const outJson = getArg('--json', '');
if (!target && !file) { console.error('用法：a11y_audit.mjs --url <url> 或 --file <html>'); process.exit(2); }
if (!target) target = pathToFileURL(path.resolve(file)).href;

const __dir = path.dirname(fileURLToPath(import.meta.url));
const axePath = path.join(__dir, 'vendor', 'axe.min.js');
if (!fs.existsSync(axePath)) { console.error('缺少 vendor/axe.min.js'); process.exit(3); }
const axeSrc = fs.readFileSync(axePath, 'utf8');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!fs.existsSync(CHROME)) { console.error('找不到 Chrome：' + CHROME); process.exit(3); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

const prof = fs.mkdtempSync('/tmp/kb_a11y_');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-proxy-server', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let cp = 0;
for (let i = 0; i < 80; i++) { await sleep(150); const pf = path.join(prof, 'DevToolsActivePort'); if (fs.existsSync(pf)) { cp = Number(fs.readFileSync(pf, 'utf8').split('\n')[0]); if (cp) break; } }
let list = [];
for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${cp}/json`)).json(); if (list.length) break; } catch {} await sleep(200); }
const pageTarget = list.find(t => t.type === 'page');
if (!pageTarget) { console.error('Chrome 页面启动失败'); chrome.kill(); process.exit(3); }
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Accessibility.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: target });
for (let i = 0; i < 80; i++) { await sleep(150); const rs = await ev('document.readyState').catch(() => ''); if (rs === 'complete') break; }
await sleep(900);

// 1. axe
await ev(axeSrc + '\n;true');
const axeRes = await ev(`(async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.length,samples:v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(1,3).join(' '))}));})()`);
const viol = Array.isArray(axeRes) ? axeRes : [];

// 2. 键盘 Tab 走查
const tabSeq = [];
let invisible = 0;
for (let i = 0; i < 18; i++) {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(60);
  const info = await ev(`(()=>{const a=document.activeElement;if(!a||a===document.body)return null;const cs=getComputedStyle(a);const r=a.getBoundingClientRect();const name=(a.getAttribute('aria-label')||a.innerText||a.getAttribute('title')||a.value||'').trim().replace(/\\s+/g,' ').slice(0,30);const outline=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0)||(cs.boxShadow&&cs.boxShadow!=='none');return {tag:a.tagName.toLowerCase(),name,outline,cls:(a.className&&typeof a.className==='string')?a.className.slice(0,30):'',w:Math.round(r.width),h:Math.round(r.height),vis:r.width>0&&r.height>0};})()`);
  if (!info) continue;
  info.visibleFocus = info.outline;
  if (!info.outline) invisible++;
  tabSeq.push(info);
  if (tabSeq.length >= 14) break;
}

// 3. AX 树摘要
const ax = await send('Accessibility.getFullAXTree');
const axNodes = (ax.result?.nodes || []).filter(n => !n.ignored && n.role?.value);
const axSummary = { nodes: axNodes.length, headings: axNodes.filter(n => n.role.value === 'heading').length, buttons: axNodes.filter(n => n.role.value === 'button').length, links: axNodes.filter(n => n.role.value === 'link').length, images: axNodes.filter(n => n.role.value === 'image').length, unlabeledImages: axNodes.filter(n => n.role.value === 'image' && !(n.name?.value || '').trim()).length };

const result = { target, width, viewport: { width, height }, axe: { violations: viol, totalNodes: viol.reduce((a, v) => a + v.nodes, 0) }, keyboard: { stops: tabSeq.length, invisibleFocus: invisible, sequence: tabSeq }, axTree: axSummary };
const critical = viol.filter(v => v.impact === 'critical').length;
const serious = viol.filter(v => v.impact === 'serious').length;
const moderate = viol.filter(v => v.impact === 'moderate').length;
const minor = viol.filter(v => v.impact === 'minor').length;

console.log(`=== 无障碍自动实测 ${width}px ===`);
console.log(`axe violations: critical ${critical} / serious ${serious} / moderate ${moderate} / minor ${minor}（共 ${result.axe.totalNodes} 个节点）`);
for (const v of viol) { console.log(`[${(v.impact || '').toUpperCase()}] ${v.id}: ${v.help}（${v.nodes} 节点）`); for (const s of v.samples || []) console.log('   - ' + s.slice(0, 220)); }
console.log(`Tab 停靠: ${tabSeq.length} 个；不可见焦点: ${invisible}`);
console.log('Tab 顺序: ' + tabSeq.map((x, i) => `${i + 1}.${x.tag}${x.name ? '「' + x.name + '」' : ''}${x.outline ? '' : '（无焦点样式）'}`).join(' → '));
console.log(`AX 树: ${axSummary.nodes} 节点；heading ${axSummary.headings} / button ${axSummary.buttons} / link ${axSummary.links} / image ${axSummary.images}（无名称 image ${axSummary.unlabeledImages}）`);
if (outJson) fs.writeFileSync(outJson, JSON.stringify(result, null, 2));
const fail = critical + serious + invisible > 0;
console.log(fail ? 'FAIL（存在 serious/critical 或焦点不可见）' : 'PASS（自动项通过；真实读屏器仍需实测）');
ws.close(); chrome.kill(); srvClose();
function srvClose() { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }
process.exit(fail ? 1 : 0);
