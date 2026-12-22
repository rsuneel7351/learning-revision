/* Runs user JavaScript off the main thread. The page terminates this worker on timeout. */
importScripts('judge-core.js');
(0, eval)(DCJudge.JS_RUNTIME);

const MAX_LOG = 400;
let logCount = 0;
function fmt(v, depth = 0, seen = new WeakSet()) {
  if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
  if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
  if (typeof v === 'bigint') return v + 'n';
  if (typeof v === 'symbol') return v.toString();
  if (v === undefined) return 'undefined';
  if (v === null || typeof v !== 'object') return String(v);
  if (seen.has(v)) return '[Circular]';
  seen.add(v);
  if (depth > 4) return Array.isArray(v) ? '[Array]' : '[Object]';
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (Array.isArray(v)) return '[' + v.map(x => fmt(x, depth + 1, seen)).join(', ') + ']';
  if (v instanceof Map) return `Map(${v.size}) {` + [...v].map(([k, x]) => `${fmt(k, depth + 1, seen)} => ${fmt(x, depth + 1, seen)}`).join(', ') + '}';
  if (v instanceof Set) return `Set(${v.size}) {` + [...v].map(x => fmt(x, depth + 1, seen)).join(', ') + '}';
  const name = v.constructor && v.constructor.name && v.constructor.name !== 'Object' ? v.constructor.name + ' ' : '';
  return name + '{' + Object.keys(v).map(k => `${k}: ${fmt(v[k], depth + 1, seen)}`).join(', ') + '}';
}
function log(kind, args) {
  if (++logCount > MAX_LOG) { if (logCount === MAX_LOG + 1) postMessage({ type: 'log', kind: 'warn', text: '… output truncated' }); return; }
  postMessage({ type: 'log', kind, text: args.map(a => fmt(a)).join(' ') });
}
self.console = {
  log: (...a) => log('log', a), info: (...a) => log('log', a), debug: (...a) => log('log', a),
  warn: (...a) => log('warn', a), error: (...a) => log('error', a), table: (...a) => log('log', a)
};
self.onunhandledrejection = e => { e.preventDefault(); log('error', ['Uncaught (in promise)', e.reason]); };
self.addEventListener('error', e => { e.preventDefault(); log('error', [e.message]); });

onmessage = e => {
  const { mode, code, meta, tests } = e.data;
  const t0 = performance.now();
  try {
    // Indirect eval keeps top-level class/let/const private to the eval, so export the needed name explicitly.
    const want = mode === 'tests' ? (meta.kind === 'fn' ? meta.fn.name : meta.cls) : null;
    (0, eval)(want ? `${code}\n;try { globalThis.__dcx_${want} = ${want}; } catch (e) {}` : code);
  } catch (err) {
    postMessage({ type: 'done', error: `${err.name}: ${err.message}`, ms: performance.now() - t0 });
    return;
  }
  if (mode === 'tests') {
    const out = __dc.run(meta, tests);
    postMessage({ type: 'done', ...out, ms: performance.now() - t0 });
  } else {
    postMessage({ type: 'done', ms: performance.now() - t0 });
  }
};
