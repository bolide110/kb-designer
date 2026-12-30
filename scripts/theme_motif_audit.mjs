#!/usr/bin/env node
// 主题母题一致性检查 v1.0（2026-12-30）
// 用法：node scripts/theme_motif_audit.mjs --preview <示例目录>
// 检查：是否声明主题母题与动效语汇、是否有 >=3 个内联 SVG 母题资产、主背景是否真的引用母题、是否残留通用点阵/极光类占位纹理、是否支持 reduced-motion。
// 退出码：0 通过，1 红项，2 用法错。
import * as fs from 'node:fs';
import * as path from 'node:path';

const args = process.argv.slice(2);
const i = args.indexOf('--preview');
const preview = i >= 0 ? args[i + 1] : '';
if (!preview) { console.error('用法：theme_motif_audit.mjs --preview <示例目录>'); process.exit(2); }
const file = path.join(path.resolve(preview), 'index.html');
if (!fs.existsSync(file)) { console.error('找不到 index.html：' + file); process.exit(2); }
const text = fs.readFileSync(file, 'utf8');
const css = text.slice(text.indexOf('<style'), text.indexOf('</style>') + 8);
const reds = [];
const name = (css.match(/--motif-name\s*:\s*["']([^"']+)["']/) || [])[1];
const motion = (css.match(/--motif-motion\s*:\s*["']([^"']+)["']/) || [])[1];
if (!name) reds.push('未声明 --motif-name（主题母题）');
if (!motion) reds.push('未声明 --motif-motion（动效语汇）');
const motifTokens = [...css.matchAll(/--motif-[a-z0-9-]+\s*:\s*url\("data:image\/svg\+xml/g)].map(m => m[0]);
const uniqueMotifTokens = new Set(motifTokens.map(x => x.match(/--motif-[a-z0-9-]+/)[0]));
if (uniqueMotifTokens.size < 3) reds.push(`内联 SVG 母题资产 ${uniqueMotifTokens.size} 个，少于 3 个`);
const appUses = (css.match(/\.app(?:::before|::after)?\{[^}]*var\(--motif-/g) || []).length;
if (appUses < 2) reds.push(`主背景对母题资产的引用 ${appUses} 处，少于 2 处`);
if (/radial-gradient\(circle at 1px 1px/.test(css)) reds.push('仍在使用通用点阵底纹（radial-gradient(circle at 1px 1px)），主题纹样须来自母题');
if (!/prefers-reduced-motion/.test(css)) reds.push('缺少 prefers-reduced-motion 停动效规则');
if (!/@keyframes\s+[\w-]+/.test(css)) reds.push('没有任何 @keyframes 动效');
// A17：图表非零柱不得用无彩色灰；侧栏装饰须整幅铺满，禁止孤立悬浮印章/限宽缩条
const barRules = [...css.matchAll(/\.dr-wcol[^{}]*\.wt[^{}]*\{([^}]*)\}/g)].map(m => m[1]);
const neutralBar = barRules.find(r => /background\s*:[^;]*(?:var\(--(?:line|line-strong|faint|muted)\)|#[0-9a-f]{3,8})/i.test(r));
if (neutralBar) reds.push('图表柱体背景仍引用中性灰/线色（A17：非零柱必须使用主题强调色或语义色族）');
if (text.includes('dr-wcol') && !barRules.some(r => /background\s*:[^;]*var\(--accent/i.test(r))) reds.push('图表柱体没有引用主题强调色 token（A17）');
if (/class="[^"]*side-seal[^"]*"/.test(text)) reds.push('侧栏仍有独立悬浮印章 .side-seal，须缩进整幅装饰场景内部（A17）');
const sideArtHtml = (text.match(/<div class="side-art"[\s\S]*?<\/div>/) || [''])[0];
if (sideArtHtml) {
  const svgTag = (sideArtHtml.match(/<svg[^>]*>/) || [''])[0];
  if (!/preserveAspectRatio="[^"]*slice"/.test(svgTag)) reds.push('侧栏装饰 SVG 未用 slice 铺满容器，矮宽容器会被缩成细条（A17）');
}
const saCss = (css.match(/\.side-art svg\{([^}]*)\}/) || [])[1] || '';
if (/max-width\s*:/.test(saCss)) reds.push('侧栏装饰 SVG 禁止 max-width 限宽，须 width:100% 铺满（A17）');
console.log(JSON.stringify({ preview: path.resolve(preview), motifName: name || null, motifMotion: motion || null, motifAssets: [...uniqueMotifTokens], appMotifRefs: appUses, reds }, null, 2));
if (reds.length) { console.log('RED 项 ' + reds.length); reds.forEach(r => console.log('  - ' + r)); process.exit(1); }
console.log('通过：A12 主题母题一致（母题、动效语汇、背景引用与 reduced-motion 齐备）');
