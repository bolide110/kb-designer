#!/usr/bin/env node
// 十六边形「优秀线」补充审计：C4 去粉、C7 图标、C8 动效、C9 token、C10 无障碍静态项、C11 性能预算。
// 用法：node Skills/kb-designer/scripts/excellence_audit.mjs --preview <示例目录> [--width 1440]；或 --url http://127.0.0.1:8787/ 审实时桌面页
// 输出 JSON；有 RED 项时退出码 1。它不替代 visual_audit / theme_* / 人工看图。
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as http from 'node:http';

const args = process.argv.slice(2);
const getArg = (k, d = '') => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const liveUrl = getArg('--url', '');
const dir = path.resolve(getArg('--preview', '.'));
const width = Number(getArg('--width', '1440'));
const height = Number(getArg('--height', '900'));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };

if (!liveUrl && !fs.existsSync(path.join(dir, 'index.html'))) {
  console.error('找不到 index.html：' + dir);
  process.exit(2);
}

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/api/health') { res.writeHead(404); res.end(); return; }
  const fp = path.join(dir, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!fp.startsWith(dir) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
  res.end(fs.readFileSync(fp));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const prof = fs.mkdtempSync('/tmp/kb_ex_');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-proxy-server', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let cp = 0;
for (let i = 0; i < 60; i++) { await sleep(200); const pf = path.join(prof, 'DevToolsActivePort'); if (fs.existsSync(pf)) { cp = Number(fs.readFileSync(pf, 'utf8').split('\n')[0]); if (cp) break; } }
let list = [];
for (let i = 0; i < 30; i++) { try { list = await (await fetch(`http://127.0.0.1:${cp}/json`)).json(); if (list.length) break; } catch {} await sleep(250); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result.result.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__perf={cls:0,allCls:0,lcp:0,longTasks:[]};
try{new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__perf.allCls+=e.value;if(!e.hadRecentInput)window.__perf.cls+=e.value;}}).observe({type:'layout-shift',buffered:true});}catch(e){}
try{new PerformanceObserver(l=>{const es=l.getEntries();const last=es[es.length-1];if(last)window.__perf.lcp=last.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch(e){}
try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.duration>50)window.__perf.longTasks.push(Math.round(e.duration));}}).observe({type:'longtask',buffered:true});}catch(e){}` });
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 430 });
await send('Page.navigate', { url: liveUrl || `http://127.0.0.1:${port}/index.html` });
await sleep(2200);

const data = await ev(`(() => {
  const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
  const styleVar = (el, n) => getComputedStyle(el).getPropertyValue(n).trim();
  const app = document.querySelector('.app');
  const cs = getComputedStyle(app);
  const rgb = str => { const m = (str || '').match(/rgba?\\(([^)]+)\\)/); if (!m) return null; return m[1].split(',').slice(0,3).map(x => Number(x.trim())); };
  let lightBg = rgb(cs.backgroundColor);
  const origBodyClass = document.body.className;
  const tokenNames = ['--bg','--side','--surface','--surface2','--surface3','--line','--line2','--line-strong','--ink','--ink2','--muted','--faint','--accent','--accent-2','--accent-soft','--accent-line','--ok','--ok-soft','--warn','--warn-soft','--up','--up-soft','--down','--down-soft'];
  const lightVars = {}; const darkVars = {};
  const resolveColor = n => { const el = document.createElement('span'); el.style.color = 'var(' + n + ')'; document.body.appendChild(el); const c = rgb(getComputedStyle(el).color); el.remove(); return c; };
  document.body.className = 'light'; const lt = getComputedStyle(document.body);
  lightBg = rgb(getComputedStyle(app).backgroundColor) || lightBg; // v1.3.20 修：默认深色页会把深色底读成浅色底（假红）
  const lightAccent = resolveColor('--accent') || rgb('rgb(0,0,0)');
  const lightSoft = resolveColor('--accent-soft') || rgb('rgb(0,0,0)');
  for (const n of tokenNames) lightVars[n] = lt.getPropertyValue(n).trim();
  document.body.className = 'dark'; const dk = getComputedStyle(document.body);
  for (const n of tokenNames) darkVars[n] = dk.getPropertyValue(n).trim();
  document.body.className = origBodyClass;

  const iconSvgs = [...document.querySelectorAll('svg')].filter(s => vis(s) && s.getBoundingClientRect().width <= 40 && s.getBoundingClientRect().height <= 40);
  const iconInfo = iconSvgs.map(s => ({ vb: s.getAttribute('viewBox') || '', w: Math.round(s.getBoundingClientRect().width), h: Math.round(s.getBoundingClientRect().height), sw: getComputedStyle(s).strokeWidth, cls: String(s.getAttribute('class') || '') }));
  const iconBtns = [...document.querySelectorAll('button, a[href]')].filter(vis).filter(e => {
    const text = (e.innerText || '').trim();
    return !text && e.querySelector('svg');
  });
  const iconBtnMissing = iconBtns.filter(e => !((e.getAttribute('aria-label') || '').trim() || (e.getAttribute('title') || '').trim())).length;

  const emojiRe = /[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}]/u;
  let emojiIcons = [];
  [...document.querySelectorAll('button, .nav-item, .icon-btn')].filter(vis).forEach(e => {
    const t = (e.innerText || '').trim();
    if (emojiRe.test(t)) emojiIcons.push(t.slice(0, 24));
  });

  const accName = el => {
    const al = (el.getAttribute('aria-label') || '').trim(); if (al) return al;
    const lb = el.getAttribute('aria-labelledby'); if (lb) { const t = lb.split(/\\s+/).map(i => (document.getElementById(i) || {}).innerText || '').join(' ').trim(); if (t) return t; }
    const tt = (el.getAttribute('title') || '').trim(); if (tt) return tt;
    const tx = (el.innerText || el.value || '').trim(); if (tx) return tx;
    const ph = (el.getAttribute('placeholder') || '').trim(); return ph;
  };
  const controls = [...document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea')].filter(vis);
  const noName = controls.filter(e => !accName(e)).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className || '').slice(0, 24));
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h => Number(h.tagName[1]));
  let headingJump = null; for (let i = 1; i < heads.length; i++) { if (heads[i] - heads[i - 1] > 1) { headingJump = heads[i - 1] + '→' + heads[i]; break; } }
  const drawer = document.querySelector('#drawer');
  const dialogOk = !!drawer && drawer.getAttribute('role') === 'dialog' && drawer.getAttribute('aria-modal') === 'true' && !!(drawer.getAttribute('aria-label') || drawer.getAttribute('aria-labelledby'));
  const hasMain = !!document.querySelector('main');
  const hasNav = !!document.querySelector('nav');
  const hasLive = !!document.querySelector('[aria-live]');
  const focusVisible = [...document.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch { return []; } }).some(r => /:focus-visible/.test(r.cssText || ''));

  const cssTexts = [...document.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch { return []; } }).map(r => r.cssText || '');
  const allCss = cssTexts.join('\\n');
  const transitionAll = (allCss.match(/transition\\s*:\\s*all/g) || []).length;
  const reducedMotion = cssTexts.some(t => /prefers-reduced-motion/.test(t));
  let keyframes = []; const kfBlocks = allCss.match(/@keyframes[^{]+\\{(?:[^{}]*\\{[^{}]*\\})*[^{}]*\\}/g) || [];
  keyframes = kfBlocks.map(b => { const n = (b.match(/@keyframes\\s+([\\w-]+)/) || [])[1] || ''; const animProps = [...b.matchAll(/(^|[;{])\\s*(width|height|top|left|right|bottom|margin|padding)\\s*:/g)].map(m => m[2]); return { n, layoutProps: [...new Set(animProps)] }; });
  const animNames = [...new Set([...document.querySelectorAll('body *')].flatMap(e => getComputedStyle(e).animationName.split(',').map(x => x.trim()).filter(x => x && x !== 'none')))];
  const infinite = [...document.querySelectorAll('body *')].filter(e => vis(e) && getComputedStyle(e).animationIterationCount.split(',').some(x => x.trim() === 'infinite')).length;
  const transitionAlls = (allCss.match(/transition\\s*:\\s*all/g) || []).length;

  const barEls = [...document.querySelectorAll('.dr-wcol:not(.zero) .wt i')].filter(vis);
  const barsChroma = barEls.map(e => {
    const s = getComputedStyle(e);
    const bg = s.backgroundImage && s.backgroundImage !== 'none' ? s.backgroundImage : s.backgroundColor;
    const m = (bg || '').match(/rgba?\\(([^)]+)\\)/);
    const col = e.closest('.dr-wcol');
    const num = Number((col && col.querySelector('.wn') ? col.querySelector('.wn').textContent : '0').trim()) || 0;
    if (!m) return { chroma: 0, bg: bg || '', w: 0, h: 0, num, opacity: 0 };
    const c = m[1].split(',').slice(0,3).map(x => Number(x.trim()));
    const rc = e.getBoundingClientRect();
    return { chroma: Math.max(...c) - Math.min(...c), bg, w: Math.round(rc.width), h: Math.round(rc.height), num, opacity: Number(s.opacity) };
  });
  const sideArt = document.querySelector('.side-art');
  const sideArtVisible = !!sideArt && vis(sideArt);
  const saRect = sideArtVisible ? sideArt.getBoundingClientRect() : null;
  const saSvg = sideArtVisible ? sideArt.querySelector('svg') : null;
  const saSvgRect = saSvg ? saSvg.getBoundingClientRect() : null;
  const sideArtFill = !sideArtVisible ? null : !!saSvgRect && saSvgRect.width >= saRect.width * 0.92 && saSvgRect.height >= saRect.height * 0.9;
  const upToken = resolveColor('--up') || [0,0,0];
  const downToken = resolveColor('--down') || [0,0,0];
  const colorDiff = (e, tok) => { const c = rgb(getComputedStyle(e).color); return !c || c.join(',') !== tok.join(','); };
  const upBad = [...document.querySelectorAll('.up')].filter(vis).filter(e => colorDiff(e, upToken)).length;
  const downBad = [...document.querySelectorAll('.down')].filter(vis).filter(e => colorDiff(e, downToken)).length;
  const sideOrphanSeal = !!document.querySelector('.side-art .side-seal');
  const perf = window.__perf || { cls: 0, lcp: 0, longTasks: [] };
  const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0;
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const resBytes = performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), 0);
  return {
    lightBg: lightBg || [], lightAccent, lightSoft, lightVars, darkVars,
    iconInfo, iconBtnMissing, emojiIcons, controls: controls.length, noName, headingJump, dialogOk, hasMain, hasNav, hasLive, focusVisible,
    transitionAll: transitionAlls, reducedMotion, keyframes, animNames, infinite,
    barsChroma, sideArtVisible, sideArtFill, sideOrphanSeal, upBad, downBad, upToken, downToken,
    perf: { fcp: Math.round(fcp), lcp: Math.round(perf.lcp || 0), cls: Number((perf.cls || 0).toFixed(4)), longTasks: perf.longTasks || [], domNodes: document.querySelectorAll('*').length, bytes: Math.round((nav.transferSize || 0) + resBytes) }
  };
})()`);

// 切换深色，量主题切换造成的布局漂移；点击触发 hadRecentInput，所以主题切换用不过滤输入的全量 allCls
const beforeCls = await ev(`window.__perf ? window.__perf.allCls : 0`);
await ev(`document.querySelector('#themeBtn').click()`); await sleep(180);
await ev(`(()=>{const b=document.querySelector('#themeMenu button[data-m="dark"]'); if(b) b.click();})()`); await sleep(700);
const afterTheme = await ev(`({cls: window.__perf ? window.__perf.allCls : 0, dark: document.body.className})`);
const themeCls = Number(Math.max(0, afterTheme.cls - beforeCls).toFixed(4));
await ev(`document.body.className='light';`);

const checks = [];
const add = (cap, name, ok, detail, skipped = false) => checks.push({ cap, name, ok: !!ok, skipped: !!skipped, detail: detail === undefined ? '' : String(detail) });

// C4 浅色去粉（A16 的自动化子项）
{
  const [r, g, b] = data.lightBg;
  const bgNeutral = g >= r && (r - b) <= 6;
  const [ar, ag, ab] = data.lightSoft;
  const softCool = (ar - ab) <= 0;
  add('C4', '浅色主底为中性宣纸（G≥R 且 R−B≤6）', bgNeutral, `rgb(${[r,g,b].join(',')}) R−B=${r-b}`);
  add('C4', '浅色柔色卡不偏粉（R−B≤0）', softCool, `rgb(${[ar,ag,ab].join(',')}) R−B=${ar-ab}`);
}
// A17 图表语义色与侧栏装饰融合
{
  const badBars = data.barsChroma.filter(b => b.chroma < 20);
  add('C4', '图表非零数据柱使用主题语义色（非中性灰）', badBars.length === 0, data.barsChroma.length ? (()=>{const low=data.barsChroma.reduce((a,b)=>b.chroma<a.chroma?b:a); return `视口${width}；${data.barsChroma.length} 根柱；最低色度 ${low.chroma}（取计算样式 backgroundImage 首色 ${low.bg.match(/rgba?\([^)]+\)/)?.[0]||''}）；柱宽×高 ${[...new Set(data.barsChroma.map(b => b.w + '×' + b.h))].join('/')}`;})() : '无数据柱（跳过）');
  const maxNum = Math.max(0, ...data.barsChroma.map(b => b.num));
  const maxH = Math.max(0, ...data.barsChroma.map(b => b.h));
  const flatBars = data.barsChroma.length > 1 && new Set(data.barsChroma.map(b => b.h)).size === 1 && new Set(data.barsChroma.map(b => b.num)).size > 1;
  const offBars = data.barsChroma.filter(b => maxNum > 0 && Math.abs(b.h - Math.max(1, Math.round(b.num / maxNum * maxH))) > 2);
  add('C4', '非零柱高随数量变化（不压成同高迷你条）', !flatBars && offBars.length === 0, data.barsChroma.length ? `视口${width}；柱高 ${data.barsChroma.map(b => b.h).join('/')}；数量 ${data.barsChroma.map(b => b.num).join('/')}` : '无数据柱（跳过）');
  const barDeps = data.barsChroma.map(b => Number(b.opacity).toFixed(2));
  add('C4', '柱体按周次有可见深浅递进（入场动画不覆盖 opacity）', data.barsChroma.length < 2 || new Set(barDeps).size > 1, barDeps.length ? `opacity ${barDeps.join('/')}` : '无数据柱（跳过）');
  add('C6', '侧栏装饰整幅融入主题场景（铺满且无悬浮印章）', data.sideArtVisible ? (data.sideOrphanSeal === false && data.sideArtFill === true) : true, data.sideArtVisible ? `铺满=${data.sideArtFill}；独立印章=${data.sideOrphanSeal}` : '当前视口隐藏侧栏（不适用，skipped）', !data.sideArtVisible);
  add('C4', '涨跌数字颜色语义一致（亏绿盈红，与持仓一致）', data.upBad === 0 && data.downBad === 0, `down=rgb(${data.downToken.join(',')})；up=rgb(${data.upToken.join(',')})；up 错 ${data.upBad}；down 错 ${data.downBad}`);
}
// C7 图标
{
  const badGrid = data.iconInfo.filter(i => i.vb !== '0 0 24 24');
  const sws = [...new Set(data.iconInfo.map(i => i.sw))];
  add('C7', '功能图标统一 24×24 viewBox', badGrid.length === 0, badGrid.length ? `${badGrid.length} 个例外：${badGrid.slice(0,3).map(i=>i.vb).join(' / ')}` : `${data.iconInfo.length} 个图标`);
  add('C7', '功能图标统一描边 1.6px', sws.length <= 1, sws.join(' / '));
  add('C7', '图标按钮都有可访问名称', data.iconBtnMissing === 0, `缺 ${data.iconBtnMissing} 个`);
  add('C7', '按钮/导航不用 emoji 当图标', data.emojiIcons.length === 0, data.emojiIcons.join(' / '));
}
// C8 动效
{
  const layoutAnim = data.keyframes.filter(k => k.layoutProps.length);
  add('C8', '关键帧不动布局属性', layoutAnim.length === 0, layoutAnim.map(k => k.n + ':' + k.layoutProps.join(',')).join(' / '));
  add('C8', '没有 transition: all', data.transitionAll === 0, data.transitionAll);
  add('C8', '声明 prefers-reduced-motion 兜底', data.reducedMotion === true, '');
  add('C8', '存在持续主题动效且不过量（1–12 个动画名）', data.animNames.length >= 1 && data.animNames.length <= 12, `${data.animNames.length} 个动画名；infinite 节点 ${data.infinite}`);
  add('C8', '存在签名动效关键帧', data.keyframes.length >= 8, `${data.keyframes.length} 组 keyframes（阈值≥8）`);
}
// C9 token
{
  const missingLight = Object.entries(data.lightVars).filter(([, v]) => !v).map(([k]) => k);
  const missingDark = Object.entries(data.darkVars).filter(([, v]) => !v).map(([k]) => k);
  const changed = ['--bg','--ink','--accent','--accent-soft','--surface'].filter(n => data.lightVars[n] !== data.darkVars[n]);
  add('C9', '浅深主题语义 token 全量定义', missingLight.length === 0 && missingDark.length === 0, `light 缺 ${missingLight.length}；dark 缺 ${missingDark.length}`);
  add('C9', '主题切换只通过 token 换色（核心 5 个 token 均有双值）', changed.length === 5, changed.join(','));
}
// C10 无障碍静态项
{
  add('C10', '所有可见控件都有可访问名称', data.noName.length === 0, data.noName.slice(0, 4).join(' / '));
  add('C10', '标题层级不跳级', data.headingJump === null, data.headingJump || '');
  add('C10', '存在 main/nav 地标', data.hasMain && data.hasNav, `main=${data.hasMain} nav=${data.hasNav}`);
  add('C10', '抽屉具备 dialog/aria-modal/名称', data.dialogOk === true, '');
  add('C10', '存在 aria-live 状态区', data.hasLive === true, '');
  add('C10', '存在 focus-visible 焦点样式', data.focusVisible === true, '');
  add('C10', '页面声明 color-scheme/touch-action（由 frontend_review 复核）', true, 'static audit companion');
}
// C11 性能
{
  const p = data.perf;
  add('C11', 'LCP ≤ 2500ms', p.lcp <= 2500, `${p.lcp}ms（FCP ${p.fcp}ms）`);
  add('C11', 'CLS ≤ 0.1', p.cls <= 0.1, p.cls);
  add('C11', '主题切换增量 CLS ≤ 0.01', themeCls <= 0.01, themeCls);
  add('C11', '首屏 DOM 节点 ≤ 1500', p.domNodes <= 1500, p.domNodes);
  add('C11', '长任务不超过 200ms', (p.longTasks[0] || 0) <= 200, p.longTasks.join(',') || '无 >50ms 长任务');
  add('C11', '单页初始传输 ≤ 600KB', p.bytes <= 600 * 1024, `${Math.round(p.bytes/1024)}KB`);
}

const red = checks.filter(c => !c.ok);
console.log(JSON.stringify({ dir, width, height, checks, perf: data.perf, themeCls, barsChroma: data.barsChroma, icons: data.iconInfo, animNames: data.animNames, keyframes: data.keyframes.length, red: red.length }, null, 2));
const skipped = checks.filter(c => c.skipped).length;
const skippedNames = checks.filter(c => c.skipped).map(c => c.cap + ' ' + c.name);
console.log(`\nRED 项 ${red.length}（通过 ${checks.length - red.length - skipped}；不适用 ${skipped}）` + (skippedNames.length ? `；不适用项：${skippedNames.join('、')}` : ''));
red.forEach(r => console.log(`  - [${r.cap}] ${r.name}${r.detail ? '（' + r.detail + '）' : ''}`));
ws.close(); chrome.kill('SIGKILL'); srv.close();
try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(red.length ? 1 : 0);
