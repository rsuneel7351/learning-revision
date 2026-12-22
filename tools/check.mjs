#!/usr/bin/env node
// Validates handbook pages. Usage: node tools/check.mjs [file.html ...]   (no args = every page in assets/nav.js)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/nav.js'), 'utf8'), ctx);
const manifest = ctx.window.DC_NAV.flatMap(t => t.pages.map(p => p.f));
const args = process.argv.slice(2);
const files = args.length ? args.map(a => path.relative(root, path.resolve(a))) : manifest;

const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'col', 'wbr', 'area', 'base', 'embed', 'track']);
const SVG_SELF = /\/\s*>$/;
let bad = 0;

for (const f of files) {
  const errs = [], warns = [];
  const full = path.join(root, f);
  if (!fs.existsSync(full)) { console.log(`MISSING  ${f}`); bad++; continue; }
  const src = fs.readFileSync(full, 'utf8');
  const depth = f.split('/').length - 1, up = '../'.repeat(depth);

  if (!/^<!doctype html>/i.test(src.trim())) errs.push('must start with <!doctype html>');
  if (!src.includes(`href="${up}assets/style.css"`)) errs.push(`missing <link rel="stylesheet" href="${up}assets/style.css">`);
  if (!src.includes(`src="${up}assets/nav.js"`) || !src.includes(`src="${up}assets/app.js"`)) errs.push('missing nav.js / app.js script tags at end of body');
  if (!/<main class="doc[^"]*">/.test(src)) errs.push('missing <main class="doc">');
  if (depth && !/<header class="page-head">/.test(src)) errs.push('missing <header class="page-head">');
  if (/https?:\/\/[^"' ]+\.(js|css)\b/.test(src)) errs.push('external JS/CSS (CDN) is not allowed: the site must work offline');
  if (/—/.test(src)) warns.push('contains em dash characters; prefer plain punctuation');

  // Code blocks must be HTML-escaped.
  const codeRe = /<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/g;
  let m, nCode = 0;
  while ((m = codeRe.exec(src))) {
    nCode++;
    const raw = m[1].match(/<\/?[A-Za-z!][^\n]{0,40}/);
    if (raw) errs.push(`unescaped "<" inside a code block near line ${src.slice(0, m.index).split('\n').length}: ${raw[0].trim()}  (write &lt;)`);
  }
  const stripped = src.replace(codeRe, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  if (/<pre[^>]*>(?!\s*<code)/.test(stripped)) warns.push('a <pre> without <code class="lang-..."> inside');

  // Tag balance.
  const stack = [], tagRe = /<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g;
  while ((m = tagRe.exec(stripped))) {
    const [all, close, nameRaw] = m, name = nameRaw.toLowerCase();
    if (VOID.has(name) || SVG_SELF.test(all)) continue;
    const line = stripped.slice(0, m.index).split('\n').length;
    if (!close) { stack.push({ name, line }); continue; }
    if (['p', 'li', 'td', 'th', 'tr'].includes(name)) { // optional-close tags: pop back leniently
      const i = stack.map(s => s.name).lastIndexOf(name); if (i >= 0) stack.length = i; continue;
    }
    while (stack.length && ['p', 'li', 'td', 'th', 'tr'].includes(stack[stack.length - 1].name) && stack[stack.length - 1].name !== name) stack.pop();
    const topTag = stack.pop();
    if (!topTag || topTag.name !== name) { errs.push(`tag mismatch: </${name}> near stripped-line ${line}, expected </${topTag ? topTag.name : 'nothing'}> (opened near ${topTag ? topTag.line : '?'})`); break; }
  }
  const left = stack.filter(s => !['p', 'li', 'td', 'th', 'tr'].includes(s.name));
  if (!errs.some(e => e.startsWith('tag mismatch')) && left.length) errs.push(`unclosed: ${left.map(s => `<${s.name}>@${s.line}`).slice(0, 5).join(', ')}`);

  // Structure: main.doc children should be flat (no wrapping <section>/<article>).
  if (/<main class="doc[^"]*">[\s\S]*<(section|article)\b/.test(stripped)) errs.push('do not wrap content in <section>/<article>; keep h2/p/components as direct children of <main class="doc">');

  const count = re => (src.match(re) || []).length;
  const stats = {
    lines: src.split('\n').length, h2: count(/<h2[\s>]/g), qa: count(/<details class="qa"/g), cross: count(/<details class="cross"/g),
    task: count(/class="task"/g), predict: count(/class="predict"/g), quiz: count(/class="quiz"/g),
    viz: count(/class="(flow|seq|stack3d|fig|lab|trace|playground)"/g), revise: count(/class="revise"/g), code: nCode, problem: count(/<div class="problem"/g)
  };
  if (depth && stats.problem) {
    if (stats.problem < 10 && !f.endsWith('00-start-here.html')) warns.push(`only ${stats.problem} problems (target 12+); run tools/verify-problems.mjs too`);
    if (count(/<div class="trace"/g) < stats.problem) warns.push('some problems have no dry-run trace');
  } else if (depth) {
    if (stats.h2 < 6) warns.push(`only ${stats.h2} h2 sections`);
    if (stats.qa < 25) warns.push(`only ${stats.qa} Q&A (target 35+)`);
    if (stats.cross < 15) warns.push(`only ${stats.cross} cross-questions (target 25+)`);
    if (stats.viz < 6) warns.push(`only ${stats.viz} visuals (target 8+)`);
    if (stats.revise < stats.h2 - 3) warns.push(`revise boxes (${stats.revise}) fewer than sections (${stats.h2})`);
    if (stats.task + stats.predict < 8) warns.push(`only ${stats.task + stats.predict} practice/predict items (target 12+)`);
    if (stats.lines < 900) warns.push(`short page: ${stats.lines} lines`);
  }
  if (errs.length) bad++;
  console.log(`${errs.length ? 'FAIL' : 'ok  '}  ${f}  ${JSON.stringify(stats)}`);
  errs.forEach(e => console.log('   ERROR ' + e));
  warns.forEach(w => console.log('   warn  ' + w));
}
process.exit(bad ? 1 : 0);
