#!/usr/bin/env node
// Runs every problem's JS and C++ reference solutions against its tests.
// Usage: node tools/verify-problems.mjs [page.html ...]   (default: every page containing class="problem")
// Needs a local C++17 compiler (clang++ or g++). Pass --js-only to skip C++.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const J = createRequire(import.meta.url)(path.join(root, 'assets/judge-core.js'));
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const jsOnly = process.argv.includes('--js-only');
const CXX = ['clang++', 'g++', 'c++'].find(c => spawnSync(c, ['--version']).status === 0);
const files = args.length ? args.map(a => path.relative(root, path.resolve(a)))
  : fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith('.html') && !f.startsWith('node_modules') && fs.readFileSync(path.join(root, f), 'utf8').includes('class="problem"'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dcverify-'));
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const attr = (a, n) => { const m = a.match(new RegExp(`\\bdata-${n}="([^"]*)"`)); return m ? decode(m[1]) : undefined; };
const script = (b, k) => { const m = b.match(new RegExp(`<script[^>]*data-kind="${k}"[^>]*>([\\s\\S]*?)</script>`)); return m ? m[1].replace(/^\n/, '') : null; };

let total = 0, failed = 0;
for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const parts = src.split(/<div class="problem"/).slice(1);
  console.log(`\n${f}: ${parts.length} problems`);
  // dry-run JSON validity across the page
  for (const m of src.matchAll(/<div class="trace"[\s\S]*?<script type="application\/json">([\s\S]*?)<\/script>/g)) {
    try { const d = JSON.parse(m[1]); if (!Array.isArray(d.steps) || !d.steps.length) throw new Error('no steps'); }
    catch (e) { failed++; console.log(`  TRACE JSON ERROR near: ${m[1].slice(0, 80).replace(/\s+/g, ' ')} -> ${e.message}`); }
  }
  for (const raw of parts) {
    total++;
    const a = (raw.match(/^((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>/) || ['', ''])[1];
    const body = raw;
    const title = ((body.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || '?').replace(/<[^>]+>/g, '').trim();
    const problems = [];
    let meta, tests;
    try {
      meta = J.parseMeta({ sig: attr(a, 'sig'), design: attr(a, 'design'), compare: attr(a, 'compare') });
      tests = JSON.parse(script(body, 'tests'));
    } catch (e) { failed++; console.log(`  FAIL ${title}: data error ${e.message}`); continue; }
    if (!attr(a, 'id')) problems.push('missing data-id');
    if (!attr(a, 'level')) problems.push('missing data-level');
    if (tests.length < 4) problems.push(`only ${tests.length} tests (need 4+)`);
    const nextProblem = body.indexOf('<div class="problem"');
    const own = nextProblem > 0 ? body.slice(0, nextProblem) : body;
    if (!/class="trace"/.test(own)) problems.push('no dry-run trace');
    if (!/<details class="sol"/.test(own)) problems.push('no details.sol');
    if (!/<details class="hint"/.test(own)) problems.push('no hint');
    const sj = script(body, 'sol-js'), sc = script(body, 'sol-cpp');
    if (!sj) problems.push('no sol-js'); if (!sc) problems.push('no sol-cpp');

    // JS
    if (sj) {
      try {
        const ctx = vm.createContext({ console: { log() {}, warn() {}, error() {} } });
        vm.runInContext(J.JS_RUNTIME, ctx);
        vm.runInContext(sj, ctx, { timeout: 5000 });
        ctx.__meta = meta; ctx.__tests = tests;
        const out = vm.runInContext('__dc.run(__meta, __tests)', ctx, { timeout: 10000 });
        if (out.fatal) problems.push('JS ' + out.fatal);
        else out.results.forEach((r, i) => { if (r.err || !J.judge(meta.compare, tests[i].out, r.got)) problems.push(`JS test ${i + 1}: expected ${JSON.stringify(tests[i].out)} got ${r.err || r.got}`); });
      } catch (e) { problems.push('JS crash: ' + e.message); }
    }
    // C++
    if (sc && !jsOnly) {
      if (!CXX) { console.log('  (no C++ compiler found; skipping C++)'); }
      else {
        try {
          const prog = J.cppProgram(meta, tests, sc);
          const cf = path.join(tmp, 'p.cpp'), bin = path.join(tmp, 'p.out');
          fs.writeFileSync(cf, prog.source);
          const c = spawnSync(CXX, ['-std=c++17', '-O2', '-w', '-o', bin, cf], { encoding: 'utf8' });
          if (c.status !== 0) problems.push('C++ compile error:\n' + c.stderr.split('\n').slice(0, 8).map(l => l.replace(cf + ':', 'line+')).join('\n'));
          else {
            const r = spawnSync(bin, [], { encoding: 'utf8', timeout: 10000 });
            const got = J.parseCppOutput(r.stdout || '').results;
            tests.forEach((t, i) => { if (got[i] === undefined) problems.push(`C++ test ${i + 1}: no output (exit ${r.status}${r.signal ? ' ' + r.signal : ''})`); else if (!J.judge(meta.compare, t.out, got[i])) problems.push(`C++ test ${i + 1}: expected ${JSON.stringify(t.out)} got ${got[i]}`); });
          }
        } catch (e) { problems.push('C++ crash: ' + e.message); }
      }
    }
    if (problems.length) { failed++; console.log(`  FAIL ${title}\n    - ${problems.slice(0, 6).join('\n    - ')}`); }
    else console.log(`  ok   ${title}  (${tests.length} tests)`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${total - failed}/${total} problems pass${failed ? `, ${failed} FAIL` : ''}`);
process.exit(failed ? 1 : 0);
