/* CrackStack runner: code editor, JS + C++ execution, LeetCode-style judge, playgrounds and animated dry runs.
   Loaded on demand by app.js. Needs judge-core.js loaded first. */
(() => {
  'use strict';
  const J = window.DCJudge;
  const ROOT = window.DC_ROOT;
  const HL = window.DC_highlight || (s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dc:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('dc:' + k, JSON.stringify(v)); } catch { /* ignore */ } },
    del(k) { try { localStorage.removeItem('dc:' + k); } catch { /* ignore */ } }
  };
  const LANGS = { js: { label: 'JavaScript', hl: 'js', indent: '  ' }, cpp: { label: 'C++', hl: 'cpp', indent: '    ' } };
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const RUN_KEY = isMac ? '⌘↵' : 'Ctrl+↵';

  /* ================= editor ================= */
  function createEditor(host, opts) {
    let lang = opts.lang || 'js';
    host.classList.add('ed');
    host.innerHTML = '<div class="ed-gut" aria-hidden="true"></div><div class="ed-wrap"><pre class="ed-hl" aria-hidden="true"><code></code></pre><textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Code editor"></textarea></div>';
    const gut = $('.ed-gut', host), pre = $('.ed-hl', host), code = $('code', pre), ta = $('.ed-ta', host);
    ta.value = opts.value || '';
    const minLines = opts.minLines || 12, maxPx = opts.maxPx || 560;
    let quiet = false; // true while switching language: the old text must not be saved under the new language
    function render() {
      code.innerHTML = HL(ta.value + '\n', LANGS[lang].hl);
      const n = ta.value.split('\n').length;
      let g = ''; for (let i = 1; i <= n; i++) g += i + '\n';
      gut.textContent = g;
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || 21;
      const h = Math.min(maxPx, Math.max(minLines, n + 1) * lh + 24);
      host.style.height = h + 'px';
      sync();
      if (!quiet && opts.onChange) opts.onChange(ta.value);
    }
    function sync() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; }
    function insert(text) {
      ta.focus();
      if (!document.execCommand('insertText', false, text)) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); }
      render();
    }
    const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
    ta.addEventListener('input', render);
    ta.addEventListener('scroll', sync);
    ta.addEventListener('keydown', e => {
      const ind = LANGS[lang].indent, v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); opts.onRun && opts.onRun(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        const endL = v.indexOf('\n', en - (en > s && v[en - 1] === '\n' ? 1 : 0)); const blockEnd = endL < 0 ? v.length : endL;
        const lines = v.slice(lineStart, blockEnd).split('\n');
        const all = lines.every(l => /^\s*\/\//.test(l) || !l.trim());
        const out = lines.map(l => !l.trim() ? l : all ? l.replace(/^(\s*)\/\/ ?/, '$1') : l.replace(/^(\s*)/, '$1// ')).join('\n');
        ta.setSelectionRange(lineStart, blockEnd); insert(out); ta.setSelectionRange(lineStart, lineStart + out.length); return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        if (s === en && !e.shiftKey) { insert(ind); return; }
        const endL = v.indexOf('\n', en - 1); const blockEnd = endL < 0 ? v.length : endL;
        const lines = v.slice(lineStart, blockEnd).split('\n');
        const out = lines.map(l => e.shiftKey ? l.replace(new RegExp('^( {1,' + ind.length + '}|\\t)'), '') : ind + l).join('\n');
        ta.setSelectionRange(lineStart, blockEnd); insert(out); ta.setSelectionRange(lineStart, lineStart + out.length); return;
      }
      if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const cur = v.slice(lineStart, s), base = (cur.match(/^\s*/) || [''])[0];
        const prev = v[s - 1], next = v[s];
        if (prev && '{[('.includes(prev) && next === PAIRS[prev]) { insert('\n' + base + ind + '\n' + base); ta.setSelectionRange(s + 1 + base.length + ind.length, s + 1 + base.length + ind.length); return; }
        insert('\n' + base + (prev && '{[(:'.includes(prev) ? ind : '')); return;
      }
      if (e.key === 'Backspace' && s === en && s > 0 && PAIRS[v[s - 1]] === v[s]) { e.preventDefault(); ta.setSelectionRange(s - 1, s + 1); insert(''); return; }
      if (e.key === 'Backspace' && s === en && s > lineStart && /^ +$/.test(v.slice(lineStart, s)) && (s - lineStart) % ind.length === 0) {
        e.preventDefault(); ta.setSelectionRange(s - ind.length, s); insert(''); return;
      }
      if (')]}"\'`'.includes(e.key) && s === en && v[s] === e.key) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
      if (PAIRS[e.key] && !e.ctrlKey && !e.metaKey) {
        const next = v[s] || '';
        const quote = `"'\``.includes(e.key);
        if (s !== en) { e.preventDefault(); const sel = v.slice(s, en); insert(e.key + sel + PAIRS[e.key]); return; }
        if (quote && /\w/.test(v[s - 1] || '')) return;
        if (!next || /[\s)\]};,]/.test(next)) { e.preventDefault(); insert(e.key + PAIRS[e.key]); ta.setSelectionRange(s + 1, s + 1); }
      }
    });
    render();
    new ResizeObserver(() => render()).observe(host);
    return {
      get value() { return ta.value; },
      set value(v) { ta.value = v; render(); },
      setLang(l) { lang = l; quiet = true; try { render(); } finally { quiet = false; } },
      focus() { ta.focus(); },
      textarea: ta
    };
  }

  /* ================= execution ================= */
  function runJs(code, { mode = 'run', meta, tests, timeout = 5000, onLog } = {}) {
    return new Promise(resolve => {
      const w = new Worker(ROOT + 'assets/judge-worker.js');
      const logs = []; let finished = false, doneMsg = null;
      const end = (extra) => { if (finished) return; finished = true; clearTimeout(timer); clearTimeout(grace); w.terminate(); resolve({ logs, ...doneMsg, ...extra }); };
      let grace = null;
      const timer = setTimeout(() => end(doneMsg ? {} : { timeout: true }), timeout);
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'log') { logs.push(m); onLog && onLog(m); }
        if (m.type === 'done') {
          doneMsg = m;
          if (mode === 'tests' || m.error) end({});
          else grace = setTimeout(() => end({}), 1200);
        }
      };
      w.onerror = e => { e.preventDefault(); doneMsg = { error: e.message }; end({}); };
      w.postMessage({ mode, code, meta, tests });
    });
  }

  const OFFLINE_CPP = 'C++ needs internet (it compiles on Compiler Explorer). JavaScript runs offline.';
  async function compileCpp(source, stdin = '') {
    if (navigator.onLine === false) return { netError: OFFLINE_CPP, offline: true };
    try {
      const r = await fetch('https://godbolt.org/api/compiler/g132/compile', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          source, lang: 'c++', allowStoreCodeDebug: false,
          options: { userArguments: '-O2 -std=c++17', executeParameters: { stdin, args: [] }, compilerOptions: { executorRequest: true }, filters: { execute: true }, tools: [], libraries: [] }
        })
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const txt = a => (a || []).map(x => x.text).join('\n');
      const b = d.buildResult || {};
      if (b.code !== 0 && b.code != null) return { buildError: txt(b.stderr) || txt(b.stdout) || 'Compilation failed.', service: 'godbolt' };
      return { stdout: txt(d.stdout), stderr: txt(d.stderr), code: d.code, timedOut: !!d.timedOut, service: 'godbolt' };
    } catch (err1) {
      try {
        const r = await fetch('https://wandbox.org/api/compile.json', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: source, compiler: 'gcc-head', 'compiler-option-raw': '-std=c++17\n-O2', stdin })
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        if (d.compiler_error && !d.program_output && d.status !== '0') return { buildError: d.compiler_error, service: 'wandbox' };
        return { stdout: d.program_output || '', stderr: d.program_error || '', code: +d.status, timedOut: /time/i.test(d.signal || ''), service: 'wandbox' };
      } catch (err2) {
        if (navigator.onLine === false) return { netError: OFFLINE_CPP, offline: true };
        return { netError: 'Could not reach the online C++ compiler (Compiler Explorer and Wandbox). Check your internet connection and try again.' };
      }
    }
  }
  function fixLines(text, offset) {
    return String(text || '').replace(/(<source>|prog\.cc|example\.cpp):(\d+):(\d+)?/g, (m, f, l, c) => {
      const n = +l - offset; return n > 0 ? `line ${n}${c ? ':' + c : ''}` : m;
    }).replace(/\x1b\[[0-9;]*m/g, '');
  }

  /* ================= output helpers ================= */
  function logHtml(logs) {
    return logs.map(l => `<div class="out-${l.kind}">${esc(l.text)}</div>`).join('');
  }

  /* ================= playground (free run) ================= */
  const DEFAULTS = {
    js: '// Write any JavaScript and press Run. console.log output appears below.\nfunction greet(name) {\n  return `Hello, ${name}!`;\n}\n\nconsole.log(greet("CrackStack"));\nconsole.log([3, 1, 2].sort((a, b) => a - b));\n',
    cpp: '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Reads two numbers from the input box and prints their sum.\n    long long a, b;\n    if (cin >> a >> b) cout << a + b << "\\n";\n    vector<int> v = {3, 1, 2};\n    sort(v.begin(), v.end());\n    for (int x : v) cout << x << " ";\n    cout << "\\n";\n    return 0;\n}\n'
  };
  function buildPlayground(host, { code, lang = 'js', stdin = '', key = null, fixedLang = false } = {}) {
    host.classList.add('pg');
    const saved = key ? store.get('pg:' + key, null) : null;
    let cur = saved ? saved.lang : lang;
    const texts = { js: DEFAULTS.js, cpp: DEFAULTS.cpp };
    if (code != null) texts[lang] = code;
    if (saved) Object.assign(texts, saved.texts);
    host.innerHTML = `<div class="pg-bar">${fixedLang ? `<span class="pg-lang">${LANGS[cur].label}</span>` : `<div class="seg"><button data-l="js">JavaScript</button><button data-l="cpp">C++</button></div>`}
      <span class="sp"></span><button class="btn" data-a="reset" title="Restore the starting code">Reset</button><button class="btn pri" data-a="run">▶ Run <kbd>${RUN_KEY}</kbd></button></div>
      <div class="pg-ed"></div>
      <div class="pg-io"><label class="pg-in"><span>Input (stdin, C++ only)</span><textarea spellcheck="false" rows="3"></textarea></label>
      <div class="pg-out"><span>Output</span><div class="out" aria-live="polite"><div class="out-dim">Press Run.</div></div></div></div>
      <p class="pg-note"></p>`;
    const ed = createEditor($('.pg-ed', host), { lang: cur, value: texts[cur], onRun: run, onChange: v => { texts[cur] = v; save(); } });
    const out = $('.out', host), inp = $('.pg-in textarea', host), note = $('.pg-note', host);
    inp.value = stdin;
    function save() { if (key) store.set('pg:' + key, { lang: cur, texts }); }
    function paint() {
      $$('.seg button', host).forEach(b => b.classList.toggle('on', b.dataset.l === cur));
      $('.pg-in', host).style.display = cur === 'cpp' ? '' : 'none';
      note.textContent = cur === 'cpp' ? 'C++ is compiled with GCC (C++17) on the free Compiler Explorer service (godbolt.org), so it needs internet and your code is sent there. JavaScript runs in your browser.' : 'JavaScript runs in your browser in a sandboxed worker. Infinite loops stop after 5 seconds. DOM and Node APIs are not available.';
    }
    host.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.l) { cur = b.dataset.l; ed.setLang(cur); ed.value = texts[cur]; paint(); save(); }
      if (b.dataset.a === 'run') run();
      if (b.dataset.a === 'reset') { texts[cur] = code != null && cur === lang ? code : DEFAULTS[cur]; ed.value = texts[cur]; save(); }
    });
    let busy = false;
    async function run() {
      if (busy) return; busy = true;
      const btn = $('[data-a=run]', host); btn.disabled = true; btn.firstChild.textContent = '… Running ';
      out.innerHTML = '';
      const t0 = performance.now();
      try {
        if (cur === 'js') {
          const r = await runJs(ed.value, { onLog: m => out.insertAdjacentHTML('beforeend', logHtml([m])) });
          if (r.error) out.insertAdjacentHTML('beforeend', `<div class="out-error">${esc(r.error)}</div>`);
          if (r.timeout) out.insertAdjacentHTML('beforeend', '<div class="out-error">Time limit exceeded (5 s). Check for an infinite loop.</div>');
          out.insertAdjacentHTML('beforeend', `<div class="out-dim">Finished in ${Math.round(performance.now() - t0)} ms${r.logs.length ? '' : ' · no output'}</div>`);
        } else {
          out.innerHTML = '<div class="out-dim">Compiling…</div>';
          const r = await compileCpp(ed.value, inp.value);
          out.innerHTML = '';
          if (r.netError) out.innerHTML = `<div class="${r.offline ? 'out-warn' : 'out-error'}">${esc(r.netError)}</div>`;
          else if (r.buildError) out.innerHTML = `<div class="out-dim">Compilation error</div><div class="out-error">${esc(fixLines(r.buildError, 0))}</div>`;
          else {
            out.innerHTML = (r.stdout ? `<div class="out-log">${esc(r.stdout)}</div>` : '') + (r.stderr ? `<div class="out-error">${esc(r.stderr)}</div>` : '') +
              (r.timedOut ? '<div class="out-error">Time limit exceeded.</div>' : '') +
              `<div class="out-dim">Exit code ${r.code} · ${Math.round(performance.now() - t0)} ms via ${r.service}</div>`;
          }
        }
      } finally { busy = false; btn.disabled = false; btn.firstChild.textContent = '▶ Run '; }
    }
    paint();
    return { run, editor: ed };
  }

  function openModal(code, lang) {
    const ov = el('div', 'fc-ov');
    ov.innerHTML = '<div class="fc pg-modal"><div class="fc-top"><b>Try it</b><span class="sp"></span><span>Edit and run. Esc closes.</span><button class="icon-btn" data-x>✕</button></div><div class="pg-host"></div></div>';
    document.body.append(ov);
    const pg = buildPlayground($('.pg-host', ov), { code, lang, fixedLang: true });
    // on touch screens do not pop the keyboard over the code the reader wants to see first
    if (!matchMedia('(pointer:coarse)').matches) pg.editor.focus();
    const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
    document.addEventListener('keydown', key);
  }

  /* ================= judge (problem) ================= */
  const PAGE = (location.pathname.split('/').slice(-2).join('/') || 'page');
  function scriptText(p, kind) { const s = p.querySelector(`script[data-kind="${kind}"]`); return s ? s.textContent.replace(/^\n/, '').replace(/\s+$/, '') + '\n' : null; }
  function initProblem(p) {
    let meta, tests;
    try {
      meta = J.parseMeta({ sig: p.dataset.sig, design: p.dataset.design, compare: p.dataset.compare });
      tests = JSON.parse(p.querySelector('script[data-kind="tests"]').textContent);
    } catch (err) { p.insertAdjacentHTML('beforeend', `<p class="out-error">Problem data error: ${esc(err.message)}</p>`); return; }
    const h = p.querySelector('h3');
    const id = p.dataset.id || (h ? h.id : 'p' + Math.random());
    const solved = () => store.get('solved:' + id, null);
    if (h) {
      const lv = p.dataset.level || 'easy';
      h.insertAdjacentHTML('beforeend', ` <span class="diff diff-${lv}">${lv}</span>${p.dataset.pattern ? `<span class="pat">${esc(p.dataset.pattern)}</span>` : ''}<span class="solved-tick" title="Solved">${solved() ? '✓ solved' : ''}</span>`);
    }
    // examples
    const shown = Math.min(tests.length, p.dataset.examples ? +p.dataset.examples : 2);
    const ex = el('div', 'examples');
    for (let i = 0; i < shown; i++) {
      const t = tests[i];
      ex.insertAdjacentHTML('beforeend', `<div class="ex"><b>Example ${i + 1}</b><pre class="ex-io">Input:  ${esc(J.describeInput(meta, t))}\nOutput: ${esc(J.show(t.out))}</pre>${t.why ? `<p>${t.why}</p>` : ''}</div>`);
    }
    if (meta.compare === 'unordered' || meta.compare === 'nested') ex.insertAdjacentHTML('beforeend', '<p class="dim small">Any order of the answer is accepted.</p>');
    const anchor = p.querySelector('details.hint, details.sol, .trace');
    p.insertBefore(ex, anchor);
    // editor
    const box = el('div', 'judge');
    box.innerHTML = `<div class="pg-bar"><div class="seg"><button data-l="js">JavaScript</button><button data-l="cpp">C++</button></div><span class="sp"></span>
      <button class="btn" data-a="reset" title="Restore the empty starter code">Reset</button><button class="btn pri" data-a="run">▶ Run tests <kbd>${RUN_KEY}</kbd></button></div>
      <div class="pg-ed"></div><div class="jres" aria-live="polite"></div>`;
    const solAnchor = p.querySelector('details.sol');
    p.insertBefore(box, solAnchor);
    const starter = { js: J.jsStarter(meta), cpp: J.cppStarter(meta) };
    let lang = store.get('lang', 'js');
    const codeKey = l => `code:${PAGE}:${id}:${l}`;
    const ed = createEditor($('.pg-ed', box), { lang, value: store.get(codeKey(lang), starter[lang]), minLines: 10, onRun: run, onChange: v => store.set(codeKey(lang), v) });
    const res = $('.jres', box);
    const paint = () => $$('.seg button', box).forEach(b => b.classList.toggle('on', b.dataset.l === lang));
    paint();
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.l && b.dataset.l !== lang) { lang = b.dataset.l; store.set('lang', lang); ed.setLang(lang); ed.value = store.get(codeKey(lang), starter[lang]); paint(); res.innerHTML = ''; }
      if (b.dataset.a === 'reset') { store.del(codeKey(lang)); ed.value = starter[lang]; }
      if (b.dataset.a === 'run') run();
    });
    let busy = false;
    async function run() {
      if (busy) return; busy = true;
      const btn = $('[data-a=run]', box); btn.disabled = true; btn.firstChild.textContent = '… Running ';
      res.innerHTML = `<div class="out-dim">${lang === 'cpp' ? 'Compiling and running on Compiler Explorer…' : 'Running…'}</div>`;
      try {
        let results = [], logs = '', fatal = null;
        if (lang === 'js') {
          const r = await runJs(ed.value, { mode: 'tests', meta, tests });
          logs = r.logs.map(l => l.text).join('\n');
          if (r.timeout) fatal = 'Time limit exceeded (5 s). Check for an infinite loop or a very slow approach.';
          else if (r.error) fatal = r.error;
          else if (r.fatal) fatal = r.fatal;
          else results = r.results;
        } else {
          let prog;
          try { prog = J.cppProgram(meta, tests, ed.value); } catch (err) { fatal = err.message; }
          if (prog) {
            const r = await compileCpp(prog.source);
            if (r.offline) { res.innerHTML = `<div class="out-warn">${esc(r.netError)}</div>`; return; }
            if (r.netError) fatal = r.netError;
            else if (r.buildError) fatal = 'Compilation error\n' + fixLines(r.buildError, prog.offset);
            else {
              const parsed = J.parseCppOutput(r.stdout);
              logs = parsed.logs + (r.stderr ? (parsed.logs ? '\n' : '') + r.stderr : '');
              results = parsed.results.map(g => ({ got: g }));
              const crashed = results.length < tests.length;
              if (r.timedOut) fatal = 'Time limit exceeded.';
              for (let i = results.length; i < tests.length; i++) results.push({ err: i === results.length && crashed ? (r.timedOut ? 'Time limit exceeded' : `Runtime error (exit code ${r.code}). Common causes: out-of-range index, null pointer, stack overflow.`) : 'Not run' });
            }
          }
        }
        if (fatal) { res.innerHTML = `<div class="jsum bad">✗ ${lang === 'cpp' && /^Compilation/.test(fatal) ? 'Compilation error' : 'Error'}</div><pre class="out-error jpre">${esc(fatal)}</pre>` + (logs ? `<div class="jlog"><b>Your output</b><pre>${esc(logs)}</pre></div>` : ''); return; }
        let pass = 0;
        const rows = tests.map((t, i) => {
          const r = results[i] || { err: 'Not run' };
          const ok = !r.err && J.judge(meta.compare, t.out, r.got);
          if (ok) pass++;
          return `<details class="jcase ${ok ? 'ok' : 'bad'}"${!ok && pass === i ? ' open' : ''}><summary>${ok ? '✓' : '✗'} Test ${i + 1}</summary>
            <div class="jkv"><span>Input</span><pre>${esc(J.describeInput(meta, t))}</pre><span>Expected</span><pre>${esc(J.show(t.out))}</pre><span>${r.err ? 'Error' : 'Your output'}</span><pre class="${r.err ? 'out-error' : ''}">${esc(r.err || (r.got.length > 2000 ? r.got.slice(0, 2000) + '…' : r.got))}</pre></div></details>`;
        });
        const all = pass === tests.length;
        if (all) { store.set('solved:' + id, { lang, at: Date.now() }); if (h) $('.solved-tick', h).textContent = '✓ solved'; updateCounter(); }
        res.innerHTML = `<div class="jsum ${all ? 'ok' : 'bad'}">${all ? '✓ Accepted' : '✗ Wrong answer'} · ${pass}/${tests.length} tests passed</div>${rows.join('')}` +
          (logs ? `<div class="jlog"><b>Your console output</b><pre>${esc(logs.slice(0, 5000))}</pre></div>` : '');
      } finally { busy = false; btn.disabled = false; btn.firstChild.textContent = '▶ Run tests '; }
    }
    // solution code tabs inside details.sol
    const sjs = scriptText(p, 'sol-js'), scpp = scriptText(p, 'sol-cpp');
    if (solAnchor && (sjs || scpp)) {
      const tabs = el('div', 'soltabs');
      tabs.innerHTML = `<div class="seg">${sjs ? '<button data-s="js">JavaScript</button>' : ''}${scpp ? '<button data-s="cpp">C++</button>' : ''}</div>` +
        (sjs ? `<pre data-lang="js" data-s="js"><code>${HL(sjs.trimEnd(), 'js')}</code></pre>` : '') +
        (scpp ? `<pre data-lang="cpp" data-s="cpp"><code>${HL(scpp.trimEnd(), 'cpp')}</code></pre>` : '');
      const show = l => { $$('[data-s]', tabs).forEach(x => { if (x.tagName === 'PRE') x.hidden = x.dataset.s !== l; else x.classList.toggle('on', x.dataset.s === l); }); };
      tabs.addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) show(b.dataset.s); });
      const codeHead = el('h4', '', 'Solution code');
      const sum = solAnchor.querySelector('summary');
      const at = solAnchor.querySelector('.sol-code-here');
      if (at) at.replaceWith(codeHead, tabs); else { sum.after(codeHead, tabs); }
      show(lang === 'cpp' && scpp ? 'cpp' : sjs ? 'js' : 'cpp');
      $$('pre', tabs).forEach(pre => {
        const b = el('button', 'copy', 'Copy'); const txt = pre.dataset.s === 'js' ? sjs : scpp;
        b.onclick = () => navigator.clipboard.writeText(txt).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1200); });
        pre.append(b);
      });
    }
  }
  function updateCounter() {
    const ps = $$('.problem'); const c = $('#dc-solved'); if (!c || !ps.length) return;
    const ids = ps.map(p => p.dataset.id || (p.querySelector('h3') || {}).id);
    const n = ids.filter(i => store.get('solved:' + i, null)).length;
    c.innerHTML = `<b>${n}/${ps.length}</b> problems solved on this page <span class="bar"><i style="width:${n / ps.length * 100}%"></i></span>`;
  }

  /* ================= animated dry run ================= */
  function initTrace(t) {
    let data;
    try { data = JSON.parse((t.querySelector('script[type="application/json"]') || {}).textContent || '{}'); }
    catch (err) { t.innerHTML = `<p class="out-error">Dry-run data error: ${esc(err.message)}</p>`; return; }
    const steps = data.steps || []; if (!steps.length) return;
    // resolve inherited state
    const states = []; let arrays = {}, grids = {}, vars = {};
    for (const s of steps) {
      arrays = { ...arrays, ...(s.arrays || {}) }; grids = { ...grids, ...(s.grids || {}) };
      vars = s.vars === null ? {} : { ...vars, ...(s.vars || {}) };
      Object.keys(vars).forEach(k => { if (vars[k] === null) delete vars[k]; });
      states.push({ ...s, arrays: { ...arrays }, grids: { ...grids }, vars: { ...vars } });
    }
    const codeLines = data.code ? (Array.isArray(data.code) ? data.code : data.code.split('\n')) : null;
    t.innerHTML = `<div class="viz-head"><span>${esc(t.dataset.title || 'Dry run')}</span><span class="sp"></span>
      <button data-a="first" title="First step">⏮</button><button data-a="prev">‹ Prev</button><button data-a="play">▶ Play</button><button data-a="next">Next ›</button></div>
      <div class="tr-body"><div class="tr-viz"><div class="tr-data"></div><div class="tr-vars"></div></div>${codeLines ? '<pre class="tr-code"></pre>' : ''}</div>
      <div class="tr-foot"><input type="range" min="0" max="${states.length - 1}" value="0" aria-label="Step"><span class="tr-n"></span></div>
      <div class="flow-cap tr-note"></div>`;
    const dataBox = $('.tr-data', t), varBox = $('.tr-vars', t), note = $('.tr-note', t), range = $('input', t), nBox = $('.tr-n', t), codeBox = $('.tr-code', t);
    if (codeBox) codeBox.innerHTML = codeLines.map((l, i) => `<div class="tr-line" data-i="${i + 1}"><span class="tr-ln">${i + 1}</span>${HL(l, data.lang || 'js') || ' '}</div>`).join('');
    const setOf = (m, name) => new Set(((m || {})[name] || []).map(x => Array.isArray(x) ? x.join(',') : String(x)));
    function cellCls(st, name, key) {
      return ['ok', 'bad', 'hi', 'dim'].filter(k => setOf(st[k], name).has(key)).map(k => 'c-' + k).join(' ');
    }
    let i = 0, timer = null;
    function draw() {
      const st = states[i];
      let h = '';
      for (const [name, raw] of Object.entries(st.arrays)) {
        const arr = typeof raw === 'string' ? [...raw] : raw;
        const ptrs = (st.ptr || {})[name] || {};
        const byIdx = {};
        Object.entries(ptrs).forEach(([p, idx]) => { if (idx == null) return; (byIdx[idx] = byIdx[idx] || []).push(p); });
        h += `<div class="tr-arr"><div class="tr-name">${esc(name)}</div><div class="tr-cells" style="--n:${Math.max(arr.length, 1)}">`;
        if (!arr.length) h += '<div class="tr-empty">empty</div>';
        arr.forEach((v, k) => {
          h += `<div class="tr-cell ${cellCls(st, name, String(k))}"><div class="tr-ptr">${(byIdx[k] || []).map(p => `<span>${esc(p)}</span>`).join('')}</div><div class="tr-v">${esc(v === null ? '∅' : typeof v === 'object' ? JSON.stringify(v) : v)}</div><div class="tr-i">${k}</div></div>`;
        });
        const beyond = Object.entries(byIdx).filter(([k]) => +k >= arr.length || +k < 0);
        if (beyond.length) h += `<div class="tr-cell tr-ghost"><div class="tr-ptr">${beyond.map(([k, ps]) => ps.map(p => `<span>${esc(p)}=${k}</span>`).join('')).join('')}</div><div class="tr-v">·</div><div class="tr-i"> </div></div>`;
        h += '</div></div>';
      }
      for (const [name, grid] of Object.entries(st.grids)) {
        const rl = (data.rowLabels || {})[name], cl = (data.colLabels || {})[name];
        h += `<div class="tr-arr"><div class="tr-name">${esc(name)}</div><table class="tr-grid"><tr><th></th>${(grid[0] || []).map((_, c) => `<th>${esc(cl ? cl[c] : c)}</th>`).join('')}</tr>`;
        grid.forEach((row, r) => {
          h += `<tr><th>${esc(rl ? rl[r] : r)}</th>${row.map((v, c) => `<td class="${cellCls(st, name, r + ',' + c)}">${esc(v === null ? '' : v)}</td>`).join('')}</tr>`;
        });
        h += '</table></div>';
      }
      dataBox.innerHTML = h;
      const vs = Object.entries(st.vars);
      varBox.innerHTML = vs.length ? '<table class="tr-vt">' + vs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</td></tr>`).join('') + '</table>' : '';
      note.innerHTML = `<b class="n">Step ${i + 1}/${states.length}</b>${st.note ? '<br>' + st.note : ''}`;
      range.value = i; nBox.textContent = `${i + 1} / ${states.length}`;
      if (codeBox) $$('.tr-line', codeBox).forEach(l => l.classList.toggle('on', +l.dataset.i === st.line || (Array.isArray(st.line) && st.line.includes(+l.dataset.i))));
    }
    const playBtn = $('[data-a=play]', t);
    const stop = () => { clearInterval(timer); timer = null; playBtn.textContent = '▶ Play'; };
    t.addEventListener('click', e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'play') { if (timer) return stop(); if (i === states.length - 1) i = 0; playBtn.textContent = '❚❚ Pause'; draw(); timer = setInterval(() => { if (i >= states.length - 1) return stop(); i++; draw(); }, +t.dataset.speed || 1500); return; }
      stop();
      if (a === 'first') i = 0;
      if (a === 'prev') i = Math.max(0, i - 1);
      if (a === 'next') i = Math.min(states.length - 1, i + 1);
      draw();
    });
    range.addEventListener('input', () => { stop(); i = +range.value; draw(); });
    draw();
  }

  /* ================= boot ================= */
  function boot(root = document) {
    $$('.trace', root).forEach(t => { if (!t.dataset.ready) { t.dataset.ready = 1; initTrace(t); } });
    $$('.problem', root).forEach(p => { if (!p.dataset.ready) { p.dataset.ready = 1; initProblem(p); } });
    $$('.playground', root).forEach(p => { if (!p.dataset.ready) { p.dataset.ready = 1; buildPlayground(p, { lang: p.dataset.lang || 'js', key: p.dataset.key || 'main' }); } });
    const ps = $$('.problem', root);
    if (ps.length && !$('#dc-solved')) {
      const head = $('.page-head');
      const c = el('div', 'solved-bar'); c.id = 'dc-solved';
      (head ? head : ps[0]).after(c);
      updateCounter();
    }
  }
  window.DCRunner = { boot, openModal, createEditor, runJs, compileCpp, buildPlayground };
  boot();
})();
