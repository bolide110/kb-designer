#!/usr/bin/env node
// 知识库设计师视觉门槛量测 v1.10（2026-12-30，控件高度阈值按视口宽度：桌面 32px / 手机 44px；font-size:0 节点单列不计入字号档位；v1.7 数字字体族统一；v1.8 任务流转五阶段轨道；v1.9 持仓列表不静默截断；v1.10 首屏数据总览高度与任务区起始位预算）
// 用法（在知识库根目录执行）：
//   node 知识库架构管理员_连横/Skills/kb-designer/scripts/visual_audit.mjs --preview <示例目录> [--width 1600] [--json /path/out.json]
// 覆盖：A2 文字对比度（正文 4.5:1 / 大字 3:1；大字=≥24px 常规或 ≥18.66px 粗体；按实际纯色底）、A3 字号档位与 <10px（font-size:0 节点单列 zeroFontNodes）、A4 可见圆角（四角、含百分比与 pill 999）、A5 仅深色 .card 单层阴影、A7 可点控件高度（按视口宽度：390/430 按 44px，其余按 32px；浅/深两主题；以语义选择器为准）、横向溢出。
// 不覆盖：A1 色彩气质、A2 ink4 是否用于有效信息、渐变/图片底上的对比度、A6 间距/对齐、A8 动效叙事、A7 无 ARIA/onclick 的 div 点击绑定、B 类 1–10 项；这些仍须人工看图、board_selfcheck 与录屏判断。
// 控件的私有类名（.btn/.sel/.seg span/.dm/.diary/.gild/.go/.rld）只作 controlsPrivate 观察列，不参与 minControl 判定。
// 退出码：0 机器项无红；1 有红；2 用法错；3 环境错（缺 Chrome/启动超时）。
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as http from 'node:http';

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PREVIEW = argOf('--preview', '');
const WIDTH = Number(argOf('--width', '1600'));
const JSON_OUT = argOf('--json', `/tmp/kb_visual_audit_${Date.now()}.json`);
if (!PREVIEW) { console.error('缺少 --preview <示例目录>'); process.exit(2); }
const dir = path.resolve(PREVIEW);
if (!fs.existsSync(path.join(dir, 'index.html'))) { console.error('目录里没有 index.html：' + dir); process.exit(2); }
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!fs.existsSync(CHROME)) { console.error('找不到 Chrome：' + CHROME + '。请安装 Chrome，或用 CHROME 环境变量指定可执行文件路径。'); process.exit(3); }

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const fp = path.join(dir, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!fp.startsWith(dir) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
  res.end(fs.readFileSync(fp));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const prof = fs.mkdtempSync('/tmp/kbva_');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-proxy-server', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });

let cdpPort = 0;
for (let i = 0; i < 60; i++) {
  await sleep(250);
  const pf = path.join(prof, 'DevToolsActivePort');
  if (fs.existsSync(pf)) {
    const p = Number(fs.readFileSync(pf, 'utf8').split('\n')[0]);
    if (p) { cdpPort = p; break; }
  }
}
if (!cdpPort) {
  try { chrome.kill('SIGKILL'); } catch {} try { srv.close(); } catch {} try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  console.error('Chrome 启动超时：未生成 DevToolsActivePort。可能被系统拦截，或 --headless=new 不可用。');
  process.exit(3);
}
let list;
for (let i = 0; i < 30; i++) {
  try { const r = await fetch(`http://127.0.0.1:${cdpPort}/json`); list = await r.json(); if (list && list.length) break; } catch {}
  await sleep(300);
}
const page = list && list.find(t => t.type === 'page');
if (!page) {
  try { chrome.kill('SIGKILL'); } catch {} try { srv.close(); } catch {} try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  console.error('Chrome 已启动，但没有可用的页面目标（/json 无 page）。');
  process.exit(3);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
let mid = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++mid; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
await sleep(1500);

const measureExpr = `(theme => {
  document.body.className = theme;
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const root = getComputedStyle(document.body);
  const val = n => root.getPropertyValue(n).trim();
  const rgba4 = c => { c = (c || '').trim(); if (!c) return null; let a = 1; let m = c.match(/rgba?\\(([^)]+)\\)/); if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; } if (c.startsWith('#')) { let h = c.slice(1); if (h.length === 3) h = h.split('').map(x => x + x).join(''); if (h.length === 8) { a = parseInt(h.slice(6, 8), 16) / 255; h = h.slice(0, 6); } return [0,2,4].map(i => parseInt(h.slice(i,i+2), 16)).concat(a); } return null; };
  const composite = (fg, bg) => { const a = fg[3] == null ? 1 : fg[3]; return [0,1,2].map(i => fg[i] * a + bg[i] * (1 - a)); };
  const lum = rgb => { const a = rgb.map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return +((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2); };
  const effectiveBg = e => { let chain = []; for (let n = e; n; n = n.parentElement) chain.push(n); let bg = [255,255,255]; for (const n of chain.reverse()) { const c = rgba4(getComputedStyle(n).backgroundColor); if (c && (c[3] == null ? 1 : c[3]) > 0) bg = composite(c, bg); } return bg; };
  const ink3 = rgba4(val('--ink3')); const ink4 = rgba4(val('--ink4'));
  const close = (a, b) => a && b && a.slice(0,3).every((v,i) => Math.abs(v - b[i]) <= 2);
  const fsMap = {}, radMap = {}, controls = [], controlsPrivate = [], controlsInline = [], smallControls = []; let small = 0, totalText = 0, zeroFont = 0, mono = 0, numberTextNodes = 0, numberFamilies = {}, ink4Nodes = 0, ink3Nodes = 0, minInk4 = null, minInk3 = null, lowContrast = 0, lowContrastBody = 0, lowContrastLarge = 0, minTextContrast = null, minBodyContrast = null, minLargeContrast = null;
  const all = [...document.querySelectorAll('body *')].filter(vis);
  for (const e of all) {
    const s = getComputedStyle(e);
    if (e.children.length === 0 && e.textContent.trim()) {
      const z = Math.round(parseFloat(s.fontSize) * 10) / 10;
      if (z <= 0) { zeroFont++; }
      else {
      totalText++;
      fsMap[z] = (fsMap[z] || 0) + 1;
      if (z < 10) small++;
      if (s.fontFamily.includes('monospace')) mono++;
      if (/[0-9]/.test(e.textContent.trim())) { numberTextNodes++; const nf = s.fontFamily; numberFamilies[nf] = (numberFamilies[nf] || 0) + 1; }
      const bg = effectiveBg(e);
      const fgRaw = rgba4(s.color);
      const fg = fgRaw ? composite(fgRaw, bg) : null;
      if (fg) {
        const cr = ratio(fg, bg);
        const fw = parseInt(s.fontWeight, 10) || 400;
        const large = z >= 24 || (z >= 18.66 && fw >= 700);
        const need = large ? 3.0 : 4.5;
        if (minTextContrast == null || cr < minTextContrast) minTextContrast = cr;
        if (large) { if (minLargeContrast == null || cr < minLargeContrast) minLargeContrast = cr; } else { if (minBodyContrast == null || cr < minBodyContrast) minBodyContrast = cr; }
        if (cr < need) { lowContrast++; if (large) lowContrastLarge++; else lowContrastBody++; }
        if (close(fgRaw, ink4)) { ink4Nodes++; if (minInk4 == null || cr < minInk4) minInk4 = cr; }
        if (close(fgRaw, ink3)) { ink3Nodes++; if (minInk3 == null || cr < minInk3) minInk3 = cr; }
      }
    }
    }
    const box = e.getBoundingClientRect(); if (box.width * box.height <= 0) { continue; }
    const rvals = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].filter(Boolean);
    const rset = new Set();
    for (const rv of rvals) {
      if (rv.endsWith('px')) { const n = parseFloat(rv); if (n > 0) rset.add(n); }
      else if (rv.endsWith('%')) { const n = parseFloat(rv); if (n > 0) rset.add(n + '%'); }
    }
    for (const rv of rset) radMap[rv] = (radMap[rv] || 0) + 1;
    if (e.matches('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="link"], [onclick], summary')) {
      const ch = Math.round(box.height);
      if (e.matches('a[href]') && getComputedStyle(e).display === 'inline') controlsInline.push(ch);
      else {
        controls.push(ch);
        if (ch < 32) smallControls.push({ tag: e.tagName.toLowerCase(), cls: String(e.className || ''), text: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 24), h: ch });
      }
    } else if (e.matches('.btn, .sel, .seg span, .dm, .diary, .gild, .go, .rld')) controlsPrivate.push(Math.round(box.height));
  }
  const fonts = Object.keys(fsMap).map(Number).sort((a,b) => a-b);
  const numKey = (a,b) => { const na = parseFloat(a), nb = parseFloat(b); return na === nb ? String(a).localeCompare(String(b)) : na - nb; };
  const radii = Object.keys(radMap).sort(numKey);
  let sheets = []; try { for (const sh of document.styleSheets) sheets.push(...[...sh.cssRules].map(r => r.cssText)); } catch {}
  const css = sheets.join('\\n');
  const shadow = sel => { const el = document.querySelector(sel); return el ? getComputedStyle(el).boxShadow : ''; };
  const taskRows = [...document.querySelectorAll('.task-row')];
  const flowTrackBad = taskRows.filter(r => { const s = r.querySelector('.task-stage'); return !s || s.querySelectorAll('.st-node').length !== 5 || s.querySelectorAll('.st-node.on').length !== 1; }).length;
  const flowTrackRows = taskRows.length - flowTrackBad;
  let holdRowsExpected = 0; try { holdRowsExpected = ((JSON.parse(document.querySelector('#app-data').textContent).status || {}).holdings || {}).rows.length || 0; } catch(e) {}
  const holdRowsRendered = document.querySelectorAll('#holdList .hold-row').length;
  const holdRowsHidden = Math.max(0, holdRowsExpected - holdRowsRendered);
  const dp = document.querySelector('.data-panel'); const dpr = dp ? dp.getBoundingClientRect() : null;
  const tp = document.querySelector('.task-panel'); const tpr = tp ? tp.getBoundingClientRect() : null;
  const dataPanelH = dpr ? Math.round(dpr.height) : null;
  const taskPanelTop = tpr ? Math.round(tpr.top) : null;
  const shadowLayers = s => s && s !== 'none' ? s.split(/,(?![^(]*\\))/).length : 0;
  return {
    theme, vw: innerWidth, overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    fonts, fontCount: fonts.length, smallUnder10: small, textNodes: totalText, zeroFontNodes: zeroFont, monoNodes: mono, numberTextNodes, numberFamilies, numberFamilyCount: Object.keys(numberFamilies).length,
    radii, radiusCount: radii.length, radiiFull: radii,
    contrastInk3: minInk3, contrastInk4: minInk4, ink3TextNodes: ink3Nodes, ink4TextNodes: ink4Nodes,
    minTextContrast, minBodyContrast, minLargeContrast, lowContrastText: lowContrast, lowContrastBodyText: lowContrastBody, lowContrastLargeText: lowContrastLarge,
    controls: [...new Set(controls)].sort((a,b) => a-b), controlsPrivate: [...new Set(controlsPrivate)].sort((a,b) => a-b), controlsInline: [...new Set(controlsInline)].sort((a,b) => a-b), minControl: controls.length ? Math.min(...controls) : null, minControlPrivate: controlsPrivate.length ? Math.min(...controlsPrivate) : null, minControlInline: controlsInline.length ? Math.min(...controlsInline) : null, smallControls: smallControls.filter((v,i,a) => a.findIndex(w => JSON.stringify(w) === JSON.stringify(v)) === i),
    cardShadow: shadow('.card'), cardShadowLayers: shadowLayers(shadow('.card')),
    panelShadow: shadow('.panel'), panelShadowLayers: shadowLayers(shadow('.panel')),
    keyframes: (css.match(/@keyframes/g) || []).length,
    reducedMotion: /prefers-reduced-motion/.test(css),
    flowTaskRows: taskRows.length, flowTrackRows, flowTrackBad,
    holdRowsExpected, holdRowsRendered, holdRowsHidden,
    dataPanelH, taskPanelTop,
    accent: val('--accent') || val('--blue') || val('--primary'),
    bodyClass: document.body.className
  };
})`;

const out = {};
for (const theme of ['light', 'dark']) {
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `(${measureExpr})(${JSON.stringify(theme)})` });
  out[theme] = r.result.result.value;
  await sleep(120);
}
ws.close(); chrome.kill('SIGKILL'); srv.close();
try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}

const isMobile = WIDTH <= 430;
const ctlMin = isMobile ? 44 : 32;
const ctlLabel = isMobile ? '手机 44px' : '桌面 32px';
const scope = ['A2 文字对比度（正文 4.5 / 大字 3.0；大字=24px 常规或 18.66px 粗体）', 'A3 字号档位/<10px', 'A4 可见圆角（四角、百分比、pill 999）', 'A5 深色 .card 单层阴影', `A7 ${ctlLabel} 可点控件高度（浅/深，语义选择器；行内 a 链接单列 controlsInline、不计入 minControl）`, 'A13 任务行五阶段流转轨道完整性', 'A14 持仓列表不静默截断', 'A15 首屏预算（数据总览≤220px、任务区起始≤630px）', '横向溢出'];
const notCovered = ['A1 色彩气质', 'A2 ink4 是否用于有效信息', '渐变/图片底上的对比度', 'A6 间距/对齐', 'A8 动效叙事', 'A7 无 ARIA/onclick 的 div 点击绑定、行内 a 链接（controlsInline 单列观察）', 'B 类 1–10 项'];
const reds = [];
for (const t of ['light', 'dark']) {
  const m = out[t];
  if (m.overflow > 0) reds.push(`${t} 横向溢出 ${m.overflow}px`);
  if (m.smallUnder10 > 0) reds.push(`${t} 小于 10px 文本 ${m.smallUnder10} 个`);
  if (m.fontCount > 6) reds.push(`${t} 字号 ${m.fontCount} 档，超过 6 档`);
  if (m.numberFamilyCount > 1) reds.push(`${t} 数字字体族 ${m.numberFamilyCount} 种（须统一同一字族）：${Object.keys(m.numberFamilies).join(' | ')}`);
  if (m.flowTrackBad > 0) reds.push(`${t} 有 ${m.flowTrackBad} 条任务行缺少五阶段流转轨道或当前节点不唯一`);
  if (m.holdRowsHidden > 0) reds.push(`${t} 持仓列表静默少显示 ${m.holdRowsHidden} 只（数据 ${m.holdRowsExpected} 只 / 页面 ${m.holdRowsRendered} 只）`);
  if (WIDTH >= 1200 && m.dataPanelH != null && m.dataPanelH > 220) reds.push(`${t} 数据总览高 ${m.dataPanelH}px，超过首屏预算 220px`);
  if (WIDTH >= 1200 && m.taskPanelTop != null && m.taskPanelTop > 630) reds.push(`${t} 任务流水起始位 ${m.taskPanelTop}px，超过 630px（13 寸首屏看不到任务/持仓）`);
  if (m.radiusCount > 5) reds.push(`${t} 圆角 ${m.radiusCount} 种，超过 5 种（含百分比与 pill 999）`);
  if (m.lowContrastText > 0) reds.push(`${t} 文字对比度不足：正文 <4.5:1 ${m.lowContrastBodyText} 处，大字 <3:1 ${m.lowContrastLargeText} 处，最低 ${m.minTextContrast}:1`);
  if (m.minControl != null && m.minControl < ctlMin) reds.push(`${t} 最小控件 ${m.minControl}px，低于${ctlLabel}`);
  if (t === 'dark' && m.cardShadowLayers === 1 && !/inset/.test(m.cardShadow)) reds.push(`dark .card 是单层阴影：${m.cardShadow}`);
}
fs.writeFileSync(JSON_OUT, JSON.stringify({ preview: dir, width: WIDTH, scope, notCovered, metrics: out, reds }, null, 2));
console.log(JSON.stringify(out, null, 2));
console.log('\n量测范围：' + scope.join('、'));
console.log('不覆盖：' + notCovered.join('、') + '（须人工看图、board_selfcheck 与录屏判断）');
console.log('结果 JSON：' + JSON_OUT);
console.log('\nRED 项 ' + reds.length);
for (const r of reds) console.log('  - ' + r);
process.exit(reds.length ? 1 : 0);
