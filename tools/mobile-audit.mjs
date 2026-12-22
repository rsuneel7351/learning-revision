#!/usr/bin/env node
// Mobile / responsive audit in headless Chrome (CDP, no packages).
// Serve the site first:   python3 -m http.server 8790
// Usage:
//   node tools/mobile-audit.mjs                      overflow check at 360px on every page in nav.js + screenshots of key pages
//   node tools/mobile-audit.mjs --overflow           only the overflow check
//   node tools/mobile-audit.mjs --shots              only screenshots
//   options: --base http://127.0.0.1:8790/  --out <dir>  --pages a.html,b.html  --sizes 360x740,1280x800
// Overflow rule: document.documentElement.scrollWidth must equal the viewport width (no sideways page scroll).
// For each offending page it prints the outermost elements that stick out past the right edge.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name, d) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : d; };
const BASE = opt('base', 'http://127.0.0.1:8790/').replace(/\/?$/, '/');
const OUT = opt('out', path.join(os.tmpdir(), 'crackstack-mobile'));
const onlyOverflow = argv.includes('--overflow'), onlyShots = argv.includes('--shots');
const doOverflow = !onlyShots, doShots = !onlyOverflow;
const SIZES = opt('sizes', '360x740,390x844,768x1024,1280x800').split(',').map(s => s.split('x').map(Number));
const KEY_PAGES = opt('pages', 'index.html,react/01-fundamentals.html,system/01-foundations.html,system/04-messaging-microservices.html,postgres/02-indexes-performance.html,practice/00-start-here.html,practice/07-trees-bst.html,practice/11-dynamic-programming.html').split(',');
// one screenshot per component type found on the page (viewport scrolled to its first instance)
const PARTS = ['.problem .judge', '.trace', '.playground', '.flow', '.seq', '.stack3d', '.tbl', '.fig', 'ul.tree', 'details.qa', '.quiz', 'pre'];

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/nav.js'), 'utf8'), ctx);
const ALL = ['index.html', ...ctx.window.DC_NAV.flatMap(t => t.pages.map(p => p.f))];

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'dcmobile-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const errors = [];

async function connect() {
  for (let i = 0; i < 50; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) return pg.webSocketDebuggerUrl; } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}
function send(method, params = {}) { return new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); }); }
async function evaluate(expr) { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; }

function onMessage(e) {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION ' + JSON.stringify(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
}
// a fresh tab per device size: touch emulation (pointer:coarse) can linger in a tab after it is switched off
let tabId = null;
async function openTab() {
  if (ws) { try { ws.close(); } catch { /* ignore */ } }
  if (tabId) await fetch(`http://127.0.0.1:${port}/json/close/${tabId}`).catch(() => {});
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  tabId = t.id;
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = onMessage;
  await send('Runtime.enable'); await send('Page.enable');
}
async function setSize(w, h) {
  await openTab();
  const mobile = w < 1024;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
  await send('Emulation.setEmitTouchEventsForMouse', { enabled: mobile, configuration: mobile ? 'mobile' : 'desktop' });
}
async function load(f) {
  await send('Page.navigate', { url: BASE + f });
  for (let i = 0; i < 60; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* navigating */ } }
  // runner.js boots problems / traces after load; give it a moment
  await sleep(700);
  await evaluate(`(async () => { for (let i = 0; i < 30; i++) { if (!document.querySelector('.problem, .trace, .playground') || document.querySelector('.judge, .tr-body, .pg-bar')) return; await new Promise(r => setTimeout(r, 100)); } })()`);
  await evaluate('document.documentElement.style.scrollBehavior = "auto"; true');
}

const OVERFLOW_JS = `(() => {
  const de = document.documentElement, vw = de.clientWidth, sw = de.scrollWidth;
  if (document.title.startsWith('Error response')) return { missing: true };
  const res = { vw, sw, iw: innerWidth, offenders: [] };
  if (sw <= vw) return res;
  const clips = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') return true; } return false; };
  const sticks = new Set();
  for (const e of document.body.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (r.width && r.right > vw + 1 && !clips(e) && getComputedStyle(e).position !== 'fixed') sticks.add(e);
  }
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '');
  for (const e of sticks) if (!sticks.has(e.parentElement)) {
    const chain = []; for (let p = e; p && p !== document.body && chain.length < 4; p = p.parentElement) chain.unshift(name(p));
    res.offenders.push(chain.join(' > ') + '  right=' + Math.round(e.getBoundingClientRect().right) + ' text="' + (e.textContent || '').trim().slice(0, 50).replace(/\\s+/g, ' ') + '"');
  }
  // long unbreakable words overflow their (narrow enough) parent without the element itself sticking out
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    const p = n.parentElement; if (!p || sticks.has(p) || !n.textContent.trim()) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const b = rg.getBoundingClientRect();
    if (b.right > vw + 1 && !clips(n.parentElement.firstChild || p) && getComputedStyle(p).overflowX === 'visible')
      res.offenders.push('text in ' + name(p) + '  right=' + Math.round(b.right) + ' "' + n.textContent.trim().slice(0, 50).replace(/\\s+/g, ' ') + '"');
  }
  return res;
})()`;

const SMALL_TARGETS_JS = `(() => {
  const out = [];
  for (const e of document.querySelectorAll('button, summary, input:not([type=hidden]), select, .side a, .toc a, .quiz li, .pager a, .search-res a')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (e.closest('.side') && !document.body.classList.contains('nav-open')) continue;
    // pre .copy buttons are drawn 32px tall but get a 44px hit area from ::after
    if (e.matches('pre .copy') && parseFloat(getComputedStyle(e, '::after').top) < 0) continue;
    if (r.height < 44 && !(e.type === 'range')) out.push((e.className || e.tagName.toLowerCase()) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  const counts = {}; out.forEach(s => { const k = s.replace(/ \\d+x\\d+$/, ''); counts[k] = (counts[k] || 0) + 1; });
  return counts;
})()`;

const slugOf = f => f.replace(/\.html$/, '').replace(/\//g, '_');
async function shot(file) {
  const s = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(file, Buffer.from(s.data, 'base64'));
}

try {
  await connect();
  fs.mkdirSync(OUT, { recursive: true });

  if (doOverflow) {
    await setSize(360, 740);
    let bad = 0, checked = 0, missing = [];
    console.log(`Overflow check at 360x740 over ${ALL.length} pages (${BASE})`);
    for (const f of ALL) {
      await load(f);
      const r = await evaluate(OVERFLOW_JS);
      if (r.missing) { missing.push(f); continue; }
      checked++;
      const sideOpen = await evaluate(`document.querySelector('.menu-btn') && (document.querySelector('.menu-btn').click(), true)`);
      const r2 = sideOpen ? await evaluate(OVERFLOW_JS) : r;
      if (sideOpen) await evaluate(`document.querySelector('.menu-btn').click(); true`);
      if (r.sw > r.vw || r2.sw > r2.vw) {
        bad++;
        console.log(`FAIL  ${f}  scrollWidth=${Math.max(r.sw, r2.sw)} viewport=${r.vw}${r2.sw > r2.vw && r.sw <= r.vw ? ' (only with menu open)' : ''}`);
        [...new Set([...r.offenders, ...r2.offenders])].slice(0, 8).forEach(o => console.log('      ' + o));
      } else console.log(`ok    ${f}`);
    }
    if (missing.length) console.log(`skipped (404, not written yet): ${missing.join(', ')}`);
    console.log(`\n${checked - bad}/${checked} pages fit 360px with no horizontal scroll.`);
    if (bad) process.exitCode = 1;
  }

  if (doShots) {
    console.log(`\nScreenshots into ${OUT}`);
    for (const [w, h] of SIZES) {
      await setSize(w, h);
      for (const f of KEY_PAGES) {
        await load(f);
        const base = path.join(OUT, `${slugOf(f)}_${w}x${h}`);
        await shot(base + '_top.png');
        if (w < 1024) {
          const opened = await evaluate(`(() => { const b = document.querySelector('.menu-btn'); if (!b || !b.offsetParent) return false; b.click(); return true; })()`);
          if (opened) { await sleep(400); await shot(base + '_menu.png'); await evaluate(`document.querySelector('.menu-btn').click(); true`); await sleep(300); }
        }
        const parts = [];
        for (const sel of PARTS) {
          const found = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: 'start' }); scrollBy(0, -70); return true; })()`);
          if (!found) continue;
          await sleep(350);
          const name = sel.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
          await shot(`${base}_${name}.png`); parts.push(name);
        }
        const small = w < 1024 ? await evaluate(SMALL_TARGETS_JS) : {};
        const nSmall = Object.values(small).reduce((a, b) => a + b, 0);
        console.log(`  ${w}x${h} ${f}: top${parts.length ? ', ' + parts.join(', ') : ''}${nSmall ? `  | targets <44px: ${JSON.stringify(small)}` : ''}`);
      }
    }
  }
  console.log(errors.length ? '\nPAGE ERRORS:\n' + [...new Set(errors)].join('\n') : '\nno page errors');
} catch (e) { console.log('FAILED', e.stack || e.message); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch { /* ignore */ } chrome.kill(); setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500); }
