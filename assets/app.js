/* CrackStack handbook engine. Builds the shell around <main class="doc"> and wires every component. */
(() => {
  'use strict';
  const SRC = document.currentScript.src;
  const ROOT = new URL('../', SRC).href;
  const NAV = window.DC_NAV || [];
  const SITE = window.DC_SITE || { name: 'Handbook', tag: '' };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dc:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('dc:' + k, JSON.stringify(v)); } catch { /* private mode */ } }
  };

  document.documentElement.dataset.theme = store.get('theme', 'dark');
  const mq = q => window.matchMedia(q).matches;
  const COARSE = mq('(pointer:coarse)'), CALM = mq('(prefers-reduced-motion:reduce)');

  /* ---------- mobile + installable-app head tags (injected so content pages stay untouched) ---------- */
  const addHead = (tag, attrs) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); document.head.append(e); return e; };
  const vp = document.querySelector('meta[name="viewport"]');
  if (!vp) addHead('meta', { name: 'viewport', content: 'width=device-width,initial-scale=1,viewport-fit=cover' });
  else if (!/viewport-fit/.test(vp.content)) vp.content += ',viewport-fit=cover';
  const themeMeta = document.querySelector('meta[name="theme-color"]') || addHead('meta', { name: 'theme-color', content: '#0b0e14' });
  const paintThemeColor = () => themeMeta.setAttribute('content', document.documentElement.dataset.theme === 'light' ? '#f7f7f3' : '#0b0e14');
  paintThemeColor();
  if (!document.querySelector('link[rel="manifest"]')) addHead('link', { rel: 'manifest', href: ROOT + 'manifest.webmanifest' });
  if (!document.querySelector('link[rel="apple-touch-icon"]')) addHead('link', { rel: 'apple-touch-icon', href: ROOT + 'assets/icons/apple-touch-icon.png' });
  addHead('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  addHead('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  addHead('meta', { name: 'apple-mobile-web-app-title', content: 'CrackStack' });
  addHead('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black' });
  if (!document.querySelector('link[rel~="icon"]')) {
    const ic = document.createElement('link'); ic.rel = 'icon';
    ic.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c9cff"/><stop offset="1" stop-color="#e879f9"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#g)"/><text x="16" y="22" font-family="Arial" font-weight="800" font-size="17" text-anchor="middle" fill="#0b0e14">C</text></svg>');
    document.head.append(ic);
  }

  const ALL = NAV.flatMap(t => t.pages.map(p => ({ ...p, track: t })));
  let PATH = location.href.split('#')[0].split('?')[0];
  PATH = PATH.startsWith(ROOT) ? PATH.slice(ROOT.length) : '';
  if (!PATH || PATH.endsWith('/')) PATH += 'index.html';
  const CUR = ALL.find(p => p.f === PATH);
  const curIdx = ALL.indexOf(CUR);
  const doc = $('main.doc');
  if (!doc) return;
  if (CUR) {
    document.documentElement.style.setProperty('--accent', CUR.track.color);
    store.set('last', { f: CUR.f, t: CUR.t, track: CUR.track.title });
  }

  /* ---------- ids ---------- */
  const slug = s => s.toLowerCase().replace(/&[a-z]+;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'x';
  function assignIds(root) {
    const used = new Set($$('[id]', root).map(e => e.id));
    const give = (e, pre) => {
      if (e.id) return;
      let base = pre + slug(e.textContent), id = base, i = 2;
      while (used.has(id)) id = base + '-' + i++;
      used.add(id); e.id = id;
    };
    $$('main.doc h2, main.doc h3', root).forEach(h => give(h, ''));
    $$('main.doc details.qa', root).forEach(d => { const s = d.querySelector('summary'); if (s && !d.id) { const t = { textContent: s.textContent, id: '' }; give(t, 'q-'); d.id = t.id; } });
  }
  assignIds(document);

  /* ---------- progress ---------- */
  const pKey = f => 'p:' + f;
  const pageState = f => store.get(pKey(f), { d: [], n: 0 });
  const pageDone = f => { const s = pageState(f); return s.n > 0 && s.d.length >= s.n; };

  /* ---------- shell ---------- */
  const top = el('header', 'topbar');
  top.innerHTML =
    `<button class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="dc-side">☰</button>
     <a class="brand" href="${ROOT}index.html"><i>C</i><span>${esc(SITE.name)}</span></a>
     <div class="search"><input type="search" enterkeyhint="go" placeholder="${mq('(max-width:640px)') ? 'Search…' : 'Search every page…  ( / )'}" aria-label="Search"><div class="search-res"></div></div>
     <span class="pg-prog"></span>
     <span class="net-chip" title="You are offline. Pages you have opened and JavaScript still work.">Offline</span>
     <button class="icon-btn install-btn" data-act="install" title="Install CrackStack as an app (works offline)">⤓<span>Install</span></button>
     <button class="icon-btn toc-btn" data-act="toc" aria-label="On this page" aria-expanded="false" aria-controls="dc-toc" title="On this page">☷</button>
     <button class="icon-btn" data-act="theme" title="Toggle light / dark" aria-label="Toggle light or dark theme">◐</button>`;
  const shell = el('div', 'shell');
  const side = el('nav', 'side'); side.id = 'dc-side'; side.setAttribute('aria-label', 'All pages');
  const toc = el('aside', 'toc'); toc.id = 'dc-toc'; toc.setAttribute('aria-label', 'On this page');
  const backdrop = el('div', 'nav-bd');
  doc.before(shell);
  shell.append(side, doc, toc);
  document.body.prepend(el('div', 'readbar'), top);
  document.body.append(backdrop);

  function drawSide() {
    let h = `<a class="home" href="${ROOT}index.html">⌂ Home &amp; roadmap</a>`;
    for (const t of NAV) {
      const done = t.pages.filter(p => pageDone(p.f)).length;
      const open = CUR && CUR.track === t ? ' open' : '';
      h += `<details${open}><summary style="--c:${t.color}"><span class="mono">${t.mono}</span>${esc(t.title)}<span class="cnt">${done}/${t.pages.length}</span></summary><ul>`;
      for (const p of t.pages)
        h += `<li><a href="${ROOT}${p.f}" class="${p.f === PATH ? 'cur' : ''}"><span class="tick">${pageDone(p.f) ? '✓' : ''}</span>${esc(p.t)}</a></li>`;
      h += '</ul></details>';
    }
    const st = side.scrollTop;
    side.innerHTML = h; side.scrollTop = st;
  }
  drawSide();
  const curLink = $('.side a.cur'); if (curLink) curLink.scrollIntoView({ block: 'center' });

  /* ---------- drawer (sidebar on phones / tablets) and TOC dropdown ---------- */
  const body = document.body, menuBtn = $('.menu-btn', top), tocBtn = $('.toc-btn', top);
  function setNav(open, focus) {
    if (open === body.classList.contains('nav-open')) return;
    body.classList.toggle('nav-open', open);
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuBtn.textContent = open ? '✕' : '☰';
    if (open) { setToc(false); if (focus) { const a = $('a.cur', side) || $('a', side); a && setTimeout(() => a.focus({ preventScroll: true }), 60); } }
    else if (focus) menuBtn.focus();
  }
  function setToc(open) {
    if (open === body.classList.contains('toc-open')) return;
    body.classList.toggle('toc-open', open); tocBtn.setAttribute('aria-expanded', open);
    if (open) { setNav(false); const on = $('a.on', toc); on && on.scrollIntoView({ block: 'nearest' }); }
  }
  top.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'theme') {
      const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = t; store.set('theme', t); paintThemeColor();
    }
    if (b.dataset.act === 'toc') setToc(!body.classList.contains('toc-open'));
    if (b.classList.contains('menu-btn')) setNav(!body.classList.contains('nav-open'), e.detail === 0);
  });
  backdrop.addEventListener('click', () => { setNav(false); setToc(false); });
  doc.addEventListener('click', () => { setNav(false); setToc(false); });
  side.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  toc.addEventListener('click', e => { if (e.target.closest('a')) setToc(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (body.classList.contains('nav-open')) setNav(false, true);
    if (body.classList.contains('toc-open')) { setToc(false); tocBtn.focus(); }
  });
  let swipeX = null;
  side.addEventListener('touchstart', e => { swipeX = e.touches[0].clientX; }, { passive: true });
  side.addEventListener('touchend', e => { if (swipeX != null && e.changedTouches[0].clientX - swipeX < -70) setNav(false); swipeX = null; }, { passive: true });
  addEventListener('resize', () => { if (mq('(min-width:901px)')) setNav(false); if (mq('(min-width:1241px)')) setToc(false); });

  /* ---------- headings: toc + section ticks ---------- */
  const h2s = $$('h2', doc).filter(h => h.parentElement === doc);
  const state = pageState(PATH);
  state.d = state.d.filter(id => h2s.some(h => h.id === id));
  state.n = h2s.length;
  const prog = $('.pg-prog');
  const doneBox = el('div', 'page-done');
  function drawProg() {
    if (!CUR || !h2s.length) return;
    prog.textContent = `${state.d.length}/${state.n} sections done`;
    const all = state.d.length >= state.n;
    doneBox.className = 'page-done' + (all ? ' all' : '');
    doneBox.textContent = all ? '✓ Page complete. Come back for a flashcard run in 3 days.' : `Tick “Mark done” on each section as you finish it (${state.d.length}/${state.n}).`;
    $$('.toc a').forEach(a => a.classList.toggle('dn', state.d.includes(a.dataset.id)));
  }
  if (h2s.length) {
    toc.innerHTML = '<b>On this page</b>' + h2s.map(h => `<a href="#${h.id}" data-id="${h.id}">${esc(h.textContent)}</a>`).join('');
    h2s.forEach(h => {
      const txt = el('span', 'h-txt'); while (h.firstChild) txt.append(h.firstChild); h.append(txt);
      if (!CUR) return;
      const b = el('button', 'done-btn');
      const paint = () => { const on = state.d.includes(h.id); b.classList.toggle('on', on); b.textContent = on ? '✓ Done' : 'Mark done'; h.classList.toggle('is-done', on); };
      b.onclick = () => {
        const i = state.d.indexOf(h.id); i < 0 ? state.d.push(h.id) : state.d.splice(i, 1);
        store.set(pKey(PATH), state); paint(); drawProg(); drawSide();
      };
      paint(); h.append(b);
    });
    if (CUR) store.set(pKey(PATH), state);
    const links = $$('.toc a');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.dataset.id === e.target.id));
    }), { rootMargin: '-70px 0px -70% 0px' });
    h2s.forEach(h => io.observe(h));
    tocBtn.classList.add('has');
  } else toc.remove(), shell.classList.add('no-toc');

  /* ---------- toolbar: self-test, levels, flashcards, revision ---------- */
  const qas = $$('details.qa', doc);
  qas.forEach(d => {
    const lv = d.dataset.level, s = d.querySelector('summary');
    if (lv && s) s.insertAdjacentHTML('afterbegin', `<span class="lvl lvl-${lv}">${lv === 'mid' ? 'intermediate' : lv}</span>`);
  });
  $$('.task[data-level]', doc).forEach(t => { const h = t.querySelector('h4'); if (h) h.dataset.lv = t.dataset.level; });
  const head = $('.page-head', doc);
  if (CUR && head) {
    const tb = el('div', 'toolbar');
    tb.innerHTML =
      (qas.length ? `<button data-a="open">Expand all answers</button><button data-a="close">Collapse</button>
       <button data-a="fc">Flashcards (${qas.length})</button>
       <button data-l="all" class="on">All</button><button data-l="basic">Basic</button><button data-l="mid">Intermediate</button><button data-l="senior">Senior</button>` : '') +
      `<span class="sp"></span><button data-a="rev" title="Show only revision boxes, key ideas and traps">⚡ Revision mode</button>`;
    head.after(tb, el('div', 'rev-banner', 'Revision mode: only the 60-second summaries, key ideas, traps and interview scripts are shown. Turn it off to read the full page.'));
    tb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'open' || a === 'close') $$('details.qa, details.cross', doc).forEach(d => d.open = a === 'open');
      if (a === 'fc') flashcards(qas.filter(q => !q.classList.contains('hidden')));
      if (a === 'rev') b.classList.toggle('on', document.body.classList.toggle('rev'));
      if (b.dataset.l) {
        $$('[data-l]', tb).forEach(x => x.classList.toggle('on', x === b));
        qas.forEach(q => q.classList.toggle('hidden', b.dataset.l !== 'all' && q.dataset.level !== b.dataset.l));
      }
    });
  }

  /* ---------- pager ---------- */
  if (CUR) {
    const pg = el('div', 'pager'), pv = ALL[curIdx - 1], nx = ALL[curIdx + 1];
    pg.innerHTML = (pv ? `<a href="${ROOT}${pv.f}"><small>← Previous · ${esc(pv.track.title)}</small>${esc(pv.t)}</a>` : '') +
      (nx ? `<a class="nx" href="${ROOT}${nx.f}"><small>Next · ${esc(nx.track.title)} →</small>${esc(nx.t)}</a>` : '');
    doc.append(doneBox, pg);
    drawProg();
  }

  /* ---------- code: highlight + copy ---------- */
  const KW = {
    js: 'abstract any as async await boolean break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface is keyof let namespace never new null number of private protected public readonly return satisfies set static string super switch this throw true try type typeof undefined unknown var void while with yield',
    py: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self',
    sql: 'select from where and or not in is null as on join inner left right full outer cross group by order having limit offset insert into values update set delete create table index unique primary key foreign references drop alter add column constraint default check distinct union all exists between like ilike case when then else end with recursive returning begin commit rollback transaction explain analyze using desc asc over partition window rows range lateral view materialized function returns language declare if for each row trigger grant to serial bigserial int integer bigint text varchar boolean timestamp timestamptz date numeric jsonb json uuid true false count sum avg min max coalesce filter conflict do nothing vacuum isolation level concurrently generated always identity',
    sh: 'if then else elif fi for in do done while case esac function return export local echo cd sudo exit set unset source',
    go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false',
    cpp: 'auto bool break case catch char class const constexpr continue default delete do double else enum explicit false float for friend if inline int long namespace new nullptr operator private protected public return short signed sizeof static static_cast struct switch template this throw true try typedef typename unsigned using virtual void while include define pragma vector string map set unordered_map unordered_set queue stack deque priority_queue pair list array size_t cout cin endl std'
  };
  const ALIAS = { javascript: 'js', jsx: 'js', ts: 'js', tsx: 'js', typescript: 'js', vue: 'js', json: 'js', node: 'js', mongo: 'js', python: 'py', bash: 'sh', shell: 'sh', zsh: 'sh', yaml: 'sh', yml: 'sh', docker: 'sh', dockerfile: 'sh', nginx: 'sh', env: 'sh', redis: 'sh', psql: 'sql', postgres: 'sql', 'c++': 'cpp', cc: 'cpp', c: 'cpp', hpp: 'cpp', css: 'css', scss: 'css', html: 'html', xml: 'html', graphql: 'js', prisma: 'js' };
  const kwSets = {};
  function highlight(src, lang) {
    const L = ALIAS[lang] || lang;
    if (L === 'html') {
      return esc(src).replace(/(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?)([\w:-]+)|(&quot;[^&]*?&quot;)/g, (m, c, o, t, s) =>
        c ? `<span class="tk-cm">${c}</span>` : t ? `${o}<span class="tk-tag">${t}</span>` : `<span class="tk-str">${s}</span>`);
    }
    if (L === 'css') {
      return esc(src).replace(/(\/\*[\s\S]*?\*\/)|(&quot;[^&]*?&quot;|'[^'\n]*')|([\w-]+)(?=\s*:)|(#[0-9a-fA-F]{3,8}\b|\b\d[\d.]*(?:px|rem|em|%|vh|vw|s|ms|fr|deg)?\b)/g, (m, c, s, p, n) =>
        c ? `<span class="tk-cm">${c}</span>` : s ? `<span class="tk-str">${s}</span>` : p ? `<span class="tk-fn">${p}</span>` : `<span class="tk-num">${n}</span>`);
    }
    if (!KW[L]) return esc(src);
    const kws = kwSets[L] || (kwSets[L] = new Set(KW[L].split(' ')));
    const cm = L === 'sql' ? '--[^\\n]*|/\\*[\\s\\S]*?\\*/' : (L === 'py' || L === 'sh') ? '#[^\\n]*' : L === 'cpp' ? '//[^\\n]*|/\\*[\\s\\S]*?\\*/|#\\s*include\\s*<[^>\\n]*>' : '//[^\\n]*|/\\*[\\s\\S]*?\\*/';
    const str = L === 'py' ? '"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\''
      : '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`';
    const re = new RegExp(`(${cm})|(${str})|(\\b\\d[\\d_.]*n?\\b)|([A-Za-z_$][\\w$]*)`, 'g');
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index)); last = re.lastIndex;
      const t = esc(m[0]);
      if (m[1]) out += `<span class="tk-cm">${t}</span>`;
      else if (m[2]) out += `<span class="tk-str">${t}</span>`;
      else if (m[3]) out += `<span class="tk-num">${t}</span>`;
      else {
        const w = L === 'sql' ? m[4].toLowerCase() : m[4];
        if (kws.has(w)) out += `<span class="tk-kw">${t}</span>`;
        else if (src[last] === '(') out += `<span class="tk-fn">${t}</span>`;
        else if (L !== 'sql' && L !== 'sh' && /^[A-Z][a-z]/.test(m[4])) out += `<span class="tk-ty">${t}</span>`;
        else out += t;
      }
    }
    return out + esc(src.slice(last));
  }
  $$('pre', doc).forEach(pre => {
    const code = pre.querySelector('code') || pre;
    const lang = (code.className.match(/lang(?:uage)?-([\w+-]+)/) || [])[1];
    const raw = code.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    if (lang && lang !== 'text' && lang !== 'none') { code.innerHTML = highlight(raw, lang); pre.dataset.lang = lang; }
    else code.textContent = raw;
    const b = el('button', 'copy', 'Copy');
    b.onclick = () => navigator.clipboard.writeText(raw).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1200); });
    pre.append(b);
    const rl = { js: 'js', javascript: 'js', cpp: 'cpp', 'c++': 'cpp' }[lang];
    if (rl) {
      const r = el('button', 'copy runbtn', '▶ Run');
      r.title = 'Open this code in an editor and run it';
      r.onclick = () => loadRunner().then(() => window.DCRunner.openModal(raw + '\n', rl));
      pre.append(r);
    }
  });

  /* ---------- runner (editor, judge, dry runs) loaded on demand ---------- */
  window.DC_ROOT = ROOT;
  window.DC_highlight = (s, l) => highlight(s, l);
  let runnerP = null;
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.body.append(s); });
  }
  function loadRunner() {
    return runnerP || (runnerP = loadScript(ROOT + 'assets/judge-core.js').then(() => loadScript(ROOT + 'assets/runner.js')));
  }
  if ($('.problem, .trace, .playground', doc)) loadRunner();

  /* ---------- tables ---------- */
  $$('table', doc).forEach(t => { if (t.closest('.tbl')) return; const w = el('div', 'tbl'); t.before(w); w.append(t); });

  /* ---------- quiz ---------- */
  $$('.quiz', doc).forEach(q => $$('li', q).forEach(li => li.onclick = () => {
    if (q.classList.contains('answered')) return;
    q.classList.add('answered');
    $$('li', q).forEach(x => { if (x.hasAttribute('data-correct')) x.classList.add('right'); });
    if (!li.hasAttribute('data-correct')) li.classList.add('wrong');
  }));

  /* ---------- flow player ---------- */
  $$('.flow', doc).forEach(f => {
    const steps = $$(':scope > .step', f);
    if (!steps.length) return;
    const hd = el('div', 'viz-head', `<span>${esc(f.dataset.title || 'Flow')}</span><span class="sp"></span><button data-a="prev">‹ Prev</button><button data-a="play">▶ Play</button><button data-a="next">Next ›</button>`);
    const track = el('div', 'flow-track'), cap = el('div', 'flow-cap');
    const caps = steps.map((s, i) => { const p = s.querySelector('p'); const h = p ? p.innerHTML : ''; if (p) p.remove(); s.dataset.n = i + 1; track.append(s); return h; });
    f.append(hd, track, cap);
    let i = 0, timer = null;
    const playBtn = $('[data-a=play]', hd);
    const stop = () => { clearInterval(timer); timer = null; playBtn.textContent = '▶ Play'; };
    const go = n => {
      i = (n + steps.length) % steps.length;
      steps.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('past', k < i); });
      cap.innerHTML = `<b class="n">Step ${i + 1}/${steps.length} · ${esc(steps[i].textContent.trim())}</b><br>${caps[i] || ''}`;
    };
    steps.forEach((s, k) => s.onclick = () => { stop(); go(k); });
    hd.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'play') { if (timer) return stop(); playBtn.textContent = '❚❚ Pause'; go(i === steps.length - 1 ? 0 : i + 1); timer = setInterval(() => { if (i === steps.length - 1) return stop(); go(i + 1); }, +f.dataset.speed || 2200); }
      else { stop(); go(a === 'next' ? i + 1 : i - 1); }
    };
    go(0);
  });

  /* ---------- sequence diagram ---------- */
  $$('.seq', doc).forEach(s => {
    const actors = (s.dataset.actors || '').split('|').map(a => a.trim()).filter(Boolean);
    const msgs = $$(':scope > .msg', s), n = actors.length;
    if (!n || !msgs.length) return;
    const hd = el('div', 'viz-head', `<span>${esc(s.dataset.title || 'Sequence')}</span><span class="sp"></span><button data-a="step">Step ›</button><button data-a="play">▶ Replay</button><button data-a="all">Show all</button>`);
    const grid = el('div', 'seq-grid'); grid.style.setProperty('--n', n);
    grid.append(el('div', 'seq-actors', actors.map(a => `<span>${esc(a)}</span>`).join('')));
    const body = el('div', 'seq-body');
    for (let i = 0; i < n; i++) { const l = el('div', 'seq-life'); l.style.left = ((i + .5) / n * 100) + '%'; body.append(l); }
    const rows = msgs.map(m => {
      const a = +m.dataset.from || 0, b = m.dataset.to == null ? a : +m.dataset.to;
      const row = el('div', 'seq-row');
      if (a === b) { const box = el('div', 'seq-self', m.innerHTML); box.style.left = ((a + .5) / n * 100) + '%'; row.append(box); }
      else {
        const ar = el('div', 'seq-arrow' + (b < a ? ' rtl' : '') + (m.classList.contains('ret') ? ' ret' : ''), `<span>${m.innerHTML}</span>`);
        ar.style.left = ((Math.min(a, b) + .5) / n * 100) + '%'; ar.style.width = (Math.abs(b - a) / n * 100) + '%';
        row.append(ar);
      }
      m.remove(); body.append(row); return row;
    });
    grid.append(body);
    const inn = el('div', 'seq-in'); inn.append(grid); s.append(hd, inn);
    let shown = rows.length, timer = null;
    const paint = () => rows.forEach((r, k) => r.classList.toggle('off', k >= shown));
    hd.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      clearInterval(timer);
      if (a === 'all') shown = rows.length;
      if (a === 'step') shown = shown >= rows.length ? 1 : shown + 1;
      if (a === 'play') { shown = 0; timer = setInterval(() => { shown++; paint(); if (shown >= rows.length) clearInterval(timer); }, +s.dataset.speed || 1100); }
      paint();
    };
  });

  /* ---------- 3D stack ---------- */
  $$('.stack3d', doc).forEach(s => {
    const layers = $$(':scope > .layer', s), n = layers.length;
    if (!n) return;
    const palette = ['#7c9cff', '#e879f9', '#fb7185', '#f5a524', '#3ecf8e', '#38bdf8', '#a78bfa', '#facc15'];
    const hd = el('div', 'viz-head', `<span>${esc(s.dataset.title || 'Layers')}</span><span class="sp"></span><span class="dim" style="font-weight:400;font-size:12px">${COARSE ? 'drag to rotate · tap a layer' : 'drag to rotate · click a layer'}</span>`);
    const wrap = el('div', 's3-wrap'), scene = el('div', 's3-scene'), world = el('div', 's3-world'), list = el('ul', 's3-list');
    scene.style.setProperty('--n', n);
    const items = layers.map((l, i) => {
      const c = l.dataset.color || palette[i % palette.length];
      const name = (l.querySelector('b') || l).textContent.trim(), desc = l.querySelector('span') ? l.querySelector('span').innerHTML : '';
      const d = el('div', 's3-layer', esc(name)); d.style.setProperty('--c', c); d.style.setProperty('--z', n - 1 - i);
      const li = el('li', '', `<b>${esc(name)}</b><span>${desc}</span>`); li.style.setProperty('--c', c);
      world.append(d); list.append(li); l.remove();
      return [d, li];
    });
    const pick = k => items.forEach(([d, li], j) => { d.classList.toggle('on', j === k); li.classList.toggle('on', j === k); });
    items.forEach(([d, li], k) => { d.onclick = li.onclick = () => pick(k); li.onmouseenter = () => pick(k); });
    scene.append(world); wrap.append(scene, list); s.append(hd, wrap); pick(0);
    let rz = -42, sx = null;
    scene.onpointerdown = e => { sx = e.clientX; scene.classList.add('drag'); scene.setPointerCapture(e.pointerId); };
    scene.onpointermove = e => { if (sx == null) return; rz += (e.clientX - sx) * .5; sx = e.clientX; world.style.setProperty('--rz', rz + 'deg'); };
    scene.onpointerup = scene.onpointercancel = () => { sx = null; scene.classList.remove('drag'); };
    if (s.hasAttribute('data-auto') && !CALM) { let k = 0; setInterval(() => { if (sx == null && !s.matches(':hover')) pick(k = (k + 1) % n); }, 1800); }
  });

  /* ---------- flashcards ---------- */
  function flashcards(list) {
    if (!list.length) return;
    let deck = list.map(d => {
      const c = d.cloneNode(true); const s = c.querySelector('summary'); const lv = s.querySelector('.lvl'); if (lv) lv.remove();
      const q = s.innerHTML; s.remove(); $$('.copy', c).forEach(b => b.remove());
      return { q, a: c.innerHTML };
    }).sort(() => Math.random() - .5);
    const total = deck.length; let got = 0;
    const ov = el('div', 'fc-ov');
    ov.innerHTML = `<div class="fc"><div class="fc-top"><span class="fc-n"></span><span class="sp"></span><span>Space = reveal · 1 = again · 2 = got it · Esc = close</span><button class="icon-btn" data-a="x">✕</button></div>
      <div class="fc-bar"><i></i></div><div class="fc-q"></div><div class="fc-a"></div>
      <div class="fc-act"><button data-a="show">Reveal answer</button><button class="again" data-a="again">Again</button><button class="got" data-a="got">Got it</button></div></div>`;
    document.body.append(ov);
    const q = $('.fc-q', ov), a = $('.fc-a', ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
    const draw = () => {
      $('.fc-bar i', ov).style.width = (got / total * 100) + '%';
      if (!deck.length) { q.textContent = ''; a.className = 'fc-a'; a.innerHTML = `<div class="fc-end"><h3>Deck cleared: ${total}/${total}</h3><p class="dim">Repeat in 3 days. Spaced recall beats re-reading.</p></div>`; $('.fc-act', ov).remove(); return; }
      $('.fc-n', ov).textContent = `${got}/${total} known · ${deck.length} left`;
      q.innerHTML = deck[0].q; a.innerHTML = deck[0].a; a.className = 'fc-a veil'; a.scrollTop = 0;
    };
    const act = k => {
      if (k === 'x') return close();
      if (!deck.length) return;
      if (k === 'show') a.classList.remove('veil');
      if (k === 'again') { deck.push(deck.shift()); draw(); }
      if (k === 'got') { deck.shift(); got++; draw(); }
    };
    const key = e => {
      if (e.key === 'Escape') act('x');
      else if (e.key === ' ') { e.preventDefault(); act('show'); }
      else if (e.key === '1') act('again'); else if (e.key === '2') act('got');
    };
    ov.onclick = e => { if (e.target === ov) return close(); const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a); };
    document.addEventListener('keydown', key);
    draw();
  }

  /* ---------- search ---------- */
  const sIn = $('.search input'), sRes = $('.search-res');
  let index = null, building = null, sel = -1;
  function buildIndex() {
    if (index) return Promise.resolve(index);
    if (building) return building;
    const out = ALL.map(p => ({ t: p.t, s: p.track.title, u: p.f, w: 5 }));
    building = Promise.all(ALL.map(async p => {
      try {
        const r = await fetch(ROOT + p.f); if (!r.ok) return;
        const d = new DOMParser().parseFromString(await r.text(), 'text/html');
        assignIds(d);
        $$('main.doc h2, main.doc h3', d).forEach(h => out.push({ t: h.textContent.trim(), s: p.track.title + ' › ' + p.t, u: p.f + '#' + h.id, w: h.tagName === 'H2' ? 4 : 3 }));
        $$('main.doc details.qa', d).forEach(q => { const s = q.querySelector('summary'); if (s) out.push({ t: s.textContent.trim(), s: 'Q&A · ' + p.track.title + ' › ' + p.t, u: p.f + '#' + q.id, w: 2 }); });
      } catch { /* file:// or offline: titles only */ }
    })).then(() => (index = out));
    return building;
  }
  function runSearch() {
    const q = sIn.value.trim().toLowerCase();
    if (!q) { sRes.classList.remove('on'); return; }
    const toks = q.split(/\s+/);
    const hits = (index || []).map(e => { const t = e.t.toLowerCase(); return toks.every(k => t.includes(k) || e.s.toLowerCase().includes(k)) ? { e, sc: e.w + (t.startsWith(toks[0]) ? 2 : 0) + (toks.every(k => t.includes(k)) ? 3 : 0) } : null; })
      .filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 40);
    sel = -1;
    sRes.innerHTML = hits.length ? hits.map(h => `<a href="${ROOT}${h.e.u}">${esc(h.e.t)}<small>${esc(h.e.s)}</small></a>`).join('')
      : `<div class="hint">${index ? 'No match. Try fewer words.' : 'Building search index…'}</div>`;
    sRes.classList.add('on');
  }
  sIn.addEventListener('focus', () => buildIndex().then(runSearch));
  sIn.addEventListener('input', () => { runSearch(); buildIndex().then(runSearch); });
  sIn.addEventListener('keydown', e => {
    const as = $$('a', sRes);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as.forEach((a, i) => a.classList.toggle('sel', i === sel)); as[sel] && as[sel].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && as.length) location.href = as[Math.max(sel, 0)].href;
    if (e.key === 'Escape') { sIn.blur(); sRes.classList.remove('on'); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) sRes.classList.remove('on'); });
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); sIn.focus(); } });

  /* ---------- hash targets + read bar ---------- */
  function openHash() {
    const id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    const t = document.getElementById(id); if (!t) return;
    for (let p = t; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
    t.scrollIntoView();
  }
  addEventListener('hashchange', openHash); setTimeout(openHash, 60);
  const rb = $('.readbar');
  addEventListener('scroll', () => { const h = document.documentElement; rb.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%'; }, { passive: true });

  /* ---------- home page widgets ---------- */
  const grid = $('#tracks');
  if (grid) {
    grid.innerHTML = NAV.map(t => {
      const done = t.pages.filter(p => pageDone(p.f)).length, secs = t.pages.reduce((a, p) => a + pageState(p.f).d.length, 0);
      return `<a class="track" style="--c:${t.color}" href="${ROOT}${t.pages[0].f}"><span class="mono">${t.mono}</span><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p>
        <div class="bar"><i style="width:${done / t.pages.length * 100}%"></i></div><small>${done}/${t.pages.length} pages complete · ${secs} sections ticked</small></a>`;
    }).join('');
  }
  const ov = $('#overall');
  if (ov) {
    const done = ALL.filter(p => pageDone(p.f)).length, last = store.get('last', null);
    ov.innerHTML = `<div class="stat"><b>${NAV.length}</b><span>tracks</span></div><div class="stat"><b>${ALL.length}</b><span>deep-dive pages</span></div>
      <div class="stat"><b>${done}/${ALL.length}</b><span>pages you completed</span></div><div class="stat"><b>${Math.round(done / ALL.length * 100)}%</b><span>overall progress</span></div>` +
      (last ? `<a class="stat" href="${ROOT}${last.f}" style="color:inherit"><b style="font-size:16px;line-height:1.3">Continue →</b><span>${esc(last.track)} · ${esc(last.t)}</span></a>` : '');
  }
  /* ---------- installable offline app (service worker, install button, iOS hint) ---------- */
  function toast(msg, ms = 4500) {
    const t = el('div', 'toast'); t.setAttribute('role', 'status'); t.textContent = msg; document.body.append(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, ms);
  }
  const paintNet = () => body.classList.toggle('offline', !navigator.onLine);
  addEventListener('online', paintNet); addEventListener('offline', paintNet); paintNet();
  const isHttp = /^https?:$/.test(location.protocol);
  if (isHttp && 'serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', e => {
      if (!e.data || e.data.type !== 'precached') return;
      if (store.get('offline-ready', null)) return; // tell the reader once, not on every update
      store.set('offline-ready', e.data.version);
      toast(`✓ Available offline: all ${e.data.pages} pages are saved on this device.`);
    });
    const reg = () => navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => { /* private mode or blocked: site still works online */ });
    document.readyState === 'complete' ? reg() : addEventListener('load', reg);
  }
  const instBtn = $('.install-btn', top);
  let installEvt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; instBtn.classList.add('on'); });
  addEventListener('appinstalled', () => { installEvt = null; instBtn.classList.remove('on'); toast('Installed. Open CrackStack from your home screen, even offline.'); });
  instBtn.addEventListener('click', () => {
    if (!installEvt) return;
    installEvt.prompt();
    installEvt.userChoice.finally(() => { installEvt = null; instBtn.classList.remove('on'); });
  });
  const standalone = mq('(display-mode: standalone)') || navigator.standalone === true;
  const UA = navigator.userAgent;
  // iPhone / iPad Safari only (iPadOS reports a Mac UA with touch); other iOS browsers have their own install menus
  const isIOS = (/iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !/Chrome\//.test(UA))) && !/CriOS|FxiOS|EdgiOS/.test(UA);
  if (isHttp && isIOS && !standalone && !store.get('ios-hint-x', false)) {
    const h = el('div', 'ios-hint', '<span>Install: tap <b>Share</b> then <b>Add to Home Screen</b>. It works offline.</span><button class="icon-btn" aria-label="Dismiss">✕</button>');
    h.querySelector('button').onclick = () => { h.remove(); store.set('ios-hint-x', true); };
    doc.prepend(h);
  }
})();
