#!/usr/bin/env node
// 主题母题一致性检查 v1.0（2026-12-30）
// 用法：node Skills/kb-designer/scripts/theme_motif_audit.mjs --preview <示例目录>
// 检查（v1.1，2027-01-01 改判据）：主行从「母题资产 >=3 个、背景引用 >=2 处」改为「准度」：母题层数 <=2 且 >=1、纹样单元可辨尺寸 >=6px、主背景引用母题 >=1 处；另保留主题母题/动效语汇声明、通用点阵占位纹、reduced-motion、@keyframes 与 A17 图表/侧栏规则。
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
// v1.1 准度判据（2027-01-01）：层数 <=2 且 >=1，不再按数量奖励堆层
const MOTIF_LAYER_MAX = 2;
/* v1.2（2027-01-01）：层数改为「同一元素背景栈里同时出现的母题数」的最大值。
   旧口径数的是「库存里有几个 --motif-* 资产」，把库存当层数：囤 4 个母题但每次只用 1 个也会判红，
   囤 1 个却在 4 处叠着用反而通过——判据与要防的堆层问题脱钩。库存只作记录，不作层数。 */
const motifUseBlocks = [...css.matchAll(/\{([^}]*var\(--motif-[a-z0-9-]+\)[^}]*)\}/g)].map(m => m[1]);
const layersPerBlock = motifUseBlocks.map(b => new Set([...b.matchAll(/var\((--motif-[a-z0-9-]+)\)/g)].map(x => x[1])).size);
const realLayers = layersPerBlock.length ? Math.max(...layersPerBlock) : 0;
if (uniqueMotifTokens.size < 1) reds.push('未定义任何 --motif-* 内联 SVG 母题资产');
else if (realLayers > MOTIF_LAYER_MAX) reds.push(`母题层数 ${realLayers} 层（同一元素同时叠用），超过上限 ${MOTIF_LAYER_MAX}（一层材质 + 一层主纹）；库存 ${uniqueMotifTokens.size} 个仅作记录`);
const appUses = (css.match(/\.app(?:::before|::after)?\{[^}]*var\(--motif-/g) || []).length;
if (appUses < 1) reds.push('主背景没有引用任何母题资产');
// 单元可辨尺寸：background-size 的 px 值不得 < 6px（缩得太小会糊成黑块）
const motifBlocks = [...css.matchAll(/\{([^}]*var\(--motif-[a-z0-9-]+\)[^}]*)\}/g)].map(m => m[1]);
const bgSizes = motifBlocks.flatMap(b => [...b.matchAll(/background-size\s*:\s*([^;}]+)/g)].map(m => m[1]));
const tinyTile = bgSizes.find(v => /(?:^|\s)(\d+(?:\.\d+)?)px/.test(v) && parseFloat(v.match(/(\d+(?:\.\d+)?)px/)[1]) < 6);
if (tinyTile) reds.push(`纹样平铺单元小于 6px 可辨尺寸：background-size:${tinyTile.trim()}`);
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
console.log(JSON.stringify({ preview: path.resolve(preview), motifName: name || null, motifMotion: motion || null, motifLayers: uniqueMotifTokens.size, motifLayerLimit: MOTIF_LAYER_MAX, motifAssets: [...uniqueMotifTokens], appMotifRefs: appUses, manualChecks: ['对比：满页<=3% / 条带4-6% / 小块10-18%', '覆盖：8-15%', '单一形语言'], reds }, null, 2));
if (reds.length) { console.log('RED 项 ' + reds.length); reds.forEach(r => console.log('  - ' + r)); process.exit(1); }
console.log('通过：A12 主题母题准度达标（层数<=2 且 >=1、单元>=6px、动效语汇、背景引用与 reduced-motion 齐备；对比/覆盖/形语言请按 manualChecks 人工核对）');
