#!/usr/bin/env node
// Headless browser check for runner pages. Usage: node tools/browser-test.mjs <url> [--cpp] [--shot out.png]
// Loads the page, reports console errors, clicks "Run tests" with each problem's reference solution
// pasted in (JavaScript, and C++ when --cpp is given, which calls the online compiler), and prints verdicts.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const url = process.argv[2];
const doCpp = process.argv.includes('--cpp');
const shotIdx = process.argv.indexOf('--shot');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'dcchrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore' });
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
try {
  ws = new WebSocket(await connect());
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION ' + JSON.stringify(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push('console.' + m.params.type + ' ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log ' + m.params.entry.text.slice(0, 300) + ' ' + (m.params.entry.url || ''));
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Page.navigate', { url });
  await sleep(2500);
  const n = await evaluate(`document.querySelectorAll('.problem .judge').length + '/' + document.querySelectorAll('.problem').length + ' judges, ' + document.querySelectorAll('.trace .tr-body').length + '/' + document.querySelectorAll('.trace').length + ' traces'`);
  console.log('ready:', n);
  for (const lang of doCpp ? ['js', 'cpp'] : ['js']) {
    const out = await evaluate(`(async () => {
      const res = [];
      for (const p of document.querySelectorAll('.problem')) {
        const s = p.querySelector('script[data-kind="sol-${lang}"]'); if (!s) { res.push('no sol'); continue; }
        p.querySelector('.judge [data-l="${lang}"]').click();
        await new Promise(r => setTimeout(r, 50));
        const ta = p.querySelector('.judge textarea'); ta.value = s.textContent; ta.dispatchEvent(new Event('input'));
        p.querySelector('.judge [data-a="run"]').click();
        const t0 = Date.now();
        while (!p.querySelector('.jsum') && Date.now() - t0 < 30000) await new Promise(r => setTimeout(r, 200));
        const sum = p.querySelector('.jsum'); res.push((p.querySelector('h3').firstChild.textContent.trim()) + ': ' + (sum ? sum.textContent : 'NO RESULT') + (sum && !/Accepted/.test(sum.textContent) ? ' :: ' + (p.querySelector('.jres').textContent.slice(0, 300)) : ''));
      }
      return res;
    })()`);
    console.log(`\n[${lang}]`); out.forEach(l => console.log('  ' + l));
  }
  // playground + trace interaction smoke
  const extra = await evaluate(`(async () => {
    const t = document.querySelector('.trace'); let tr = 'no trace';
    if (t) { t.querySelector('[data-a=next]').click(); tr = 'trace step: ' + t.querySelector('.tr-n').textContent; }
    const pg = document.querySelector('.playground'); let pgr = 'no playground';
    if (pg) { pg.querySelector('[data-l="js"]').click(); pg.querySelector('[data-a=run]').click(); await new Promise(r => setTimeout(r, 2500)); pgr = 'playground js: ' + pg.querySelector('.out').textContent.slice(0, 120); }
    return tr + ' | ' + pgr;
  })()`);
  console.log('\n' + extra);
  const scIdx = process.argv.indexOf('--scroll');
  if (scIdx > 0) {
    await evaluate(`document.querySelectorAll('details.sol').forEach(d => d.open = true); document.documentElement.style.scrollBehavior = "auto"; const t = document.querySelector(${JSON.stringify(process.argv[scIdx + 1])}); t && t.scrollIntoView(); scrollBy(0, -70); true`);
    await sleep(800);
  }
  if (shotIdx > 0) {
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(process.argv[shotIdx + 1], Buffer.from(shot.data, 'base64'));
  }
  console.log(errors.length ? '\nERRORS:\n' + errors.join('\n') : '\nno console errors');
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch { /* ignore */ } chrome.kill(); setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500); }
