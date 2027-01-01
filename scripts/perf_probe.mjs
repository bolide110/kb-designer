#!/usr/bin/env node
// 低端设备/弱网性能实测（Chrome CDP：CPU 降速 + 网络限速 + LCP/CLS/TBT/资源量）
// 用法：node Skills/kb-designer/scripts/perf_probe.mjs --url http://127.0.0.1:8787/ --width 390 --cpu 4 --net 1.6 --latency 150
//       node Skills/kb-designer/scripts/perf_probe.mjs --file /abs/page.html
// 预算（硬门/软门）：LCP≤2.5s 硬、CLS≤0.10 硬、TBT≤200ms 硬、传输≤1.5MB 软；超预算退出 1。
// 边界：这是 Chrome 模拟降速，不等同低端真机；真机未测仍标未验证。
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const getArg = (k, d = '') => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
let target = getArg('--url', '');
const file = getArg('--file', '');
const width = Number(getArg('--width', 390));
const height = Number(getArg('--height', 844));
const cpu = Number(getArg('--cpu', 4));
const netMbps = Number(getArg('--net', 1.6));
const latency = Number(getArg('--latency', 150));
const outJson = getArg('--json', '');
if (!target && !file) { console.error('用法：perf_probe.mjs --url <url> 或 --file <html>'); process.exit(2); }
if (!target) target = pathToFileURL(path.resolve(file)).href;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!fs.existsSync(CHROME)) { console.error('找不到 Chrome：' + CHROME); process.exit(3); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

const prof = fs.mkdtempSync('/tmp/kb_perf_');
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

await send('Page.enable'); await send('Runtime.enable'); await send('Performance.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 600 });
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: Math.round(netMbps * 1024 * 1024 / 8), uploadThroughput: 750 * 1024 / 8, connectionType: 'cellular3g' });
await send('Emulation.setCPUThrottlingRate', { rate: cpu });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__perf={lcp:0,cls:0,lcpEl:'',longTasks:[],fcp:0,shifts:[]};
try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(e.hadRecentInput)return;window.__perf.cls+=e.value;var arr=[];(e.sources||[]).forEach(function(s){var n=s.node;var tag='text';if(n&&n.nodeType===1){tag=(n.id||'')+'.'+(typeof n.className==='string'?n.className:'')+' y:'+Math.round((s.previousRect&&s.previousRect.y)||0)+'->'+Math.round((s.currentRect&&s.currentRect.y)||0);}arr.push(tag);});window.__perf.shifts.push({v:e.value,t:e.startTime,src:arr.slice(0,3)});});}).observe({type:'layout-shift',buffered:true});}catch(e){}
try{new PerformanceObserver(l=>{const es=l.getEntries();const last=es[es.length-1];if(last){window.__perf.lcp=last.startTime;window.__perf.lcpEl=(last.element&&(last.element.tagName+'.'+(last.element.className||'')) )||'';}}).observe({type:'largest-contentful-paint',buffered:true});}catch(e){}
try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.duration>50)window.__perf.longTasks.push(e.duration);}}).observe({type:'longtask',buffered:true});}catch(e){}
try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.name==='first-contentful-paint')window.__perf.fcp=e.startTime;}}).observe({type:'paint',buffered:true});}catch(e){}` });
await send('Page.navigate', { url: target });
for (let i = 0; i < 100; i++) { await sleep(150); const rs = await ev('document.readyState').catch(() => ''); if (rs === 'complete') break; }
await sleep(5000);
const data = await ev(`(()=>{const p=window.__perf;const nav=performance.getEntriesByType('navigation')[0]||{};const res=performance.getEntriesByType('resource');const transfer=res.reduce((a,r)=>a+(r.transferSize||0),0)+((nav.transferSize)||0);return {fcp:Math.round(p.fcp),lcp:Math.round(p.lcp),cls:Number(p.cls.toFixed(4)),lcpEl:p.lcpEl,shifts:p.shifts.slice().sort((a,b)=>b.v-a.v).slice(0,4),tbt:Math.round(p.longTasks.reduce((a,d)=>a+Math.max(0,d-50),0)),longTasks:p.longTasks.map(d=>Math.round(d)),domNodes:document.querySelectorAll('*').length,resources:res.length,transferKB:Math.round(transfer/1024),docKB:Math.round(((nav.transferSize)||0)/1024),navDuration:Math.round(nav.duration||0)};})()`);
const pm = await send('Performance.getMetrics');
const M = Object.fromEntries((pm.result?.metrics || []).map(x => [x.name, x.value]));
const out = { target, width, cpu, netMbps, latency, ...data, scriptDurationMs: Math.round((M.ScriptDuration || 0) * 1000), layoutDurationMs: Math.round((M.LayoutDuration || 0) * 1000), heapMB: Math.round((M.JSHeapUsedSize || 0) / 1048576 * 10) / 10 };
const fail = [];
if (out.lcp > 2500) fail.push(`LCP ${out.lcp}ms > 2500`);
if (out.cls > 0.1) fail.push(`CLS ${out.cls} > 0.1`);
if (out.tbt > 200) fail.push(`TBT ${out.tbt}ms > 200`);
console.log(`=== 低端模拟性能 ${width}px / CPU ${cpu}x / ${netMbps}Mbps / ${latency}ms ===`);
console.log(`FCP ${out.fcp}ms · LCP ${out.lcp}ms（${out.lcpEl || '未知元素'}） · CLS ${out.cls} · TBT ${out.tbt}ms（长任务 ${out.longTasks.join(',') || '无'}）`);
console.log(`DOM ${out.domNodes} 节点 · 资源 ${out.resources} 个 · 传输 ${out.transferKB}KB（文档 ${out.docKB}KB） · 导航耗时 ${out.navDuration}ms`);
console.log(`脚本 ${out.scriptDurationMs}ms · 布局 ${out.layoutDurationMs}ms · JS堆 ${out.heapMB}MB`);
if (out.shifts && out.shifts.length) { console.log('主要位移源:'); for (const sh of out.shifts) console.log(`  - ${sh.v} @${sh.t}ms: ${sh.src.join(' | ')}`); }
if (out.transferKB > 1536) console.log('WARN 传输体积 > 1.5MB');
if (outJson) fs.writeFileSync(outJson, JSON.stringify(out, null, 2));
console.log(fail.length ? 'FAIL：' + fail.join('；') : 'PASS（模拟降速通过；低端真机仍需实测）');
ws.close(); chrome.kill(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(fail.length ? 1 : 0);
