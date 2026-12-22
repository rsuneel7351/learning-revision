/* CrackStack judge core. Pure functions shared by the browser (assets/runner.js, assets/judge-worker.js)
   and the offline verifier (tools/verify-problems.mjs). No DOM access here. */
(function (root) {
  'use strict';

  /* ---------- signature parsing ---------- */
  function splitTop(s, sep) {
    const out = []; let depth = 0, cur = '';
    for (const ch of s) {
      if ('<([{'.includes(ch)) depth++;
      else if ('>)]}'.includes(ch)) depth--;
      if (ch === sep && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  }
  function normType(t) {
    return t.replace(/\bconst\b/g, '').replace(/&/g, '').replace(/\s+/g, ' ').replace(/\s*([<>,*])\s*/g, '$1').trim()
      .replace(/^long long int$/, 'long long').replace(/^long$/, 'long long').replace(/^unsigned$/, 'unsigned int');
  }
  function parseParam(p) {
    const m = p.trim().match(/^([\s\S]*?)([A-Za-z_]\w*)$/);
    if (!m) throw new Error('Cannot parse parameter: ' + p);
    return { type: normType(m[1]), name: m[2], raw: p.trim() };
  }
  function parseSig(sig) {
    const m = sig.trim().replace(/;$/, '').match(/^([\s\S]+?)\s*\b([A-Za-z_]\w*)\s*\(([\s\S]*)\)\s*$/);
    if (!m) throw new Error('Cannot parse signature: ' + sig);
    const params = m[3].trim() ? splitTop(m[3], ',').map(parseParam) : [];
    return { ret: normType(m[1]), name: m[2], params, raw: sig.trim() };
  }
  function parseCtor(s) {
    const m = s.trim().match(/^([A-Za-z_]\w*)\s*\(([\s\S]*)\)\s*$/);
    if (!m) throw new Error('Cannot parse constructor: ' + s);
    return { name: m[1], params: m[2].trim() ? splitTop(m[2], ',').map(parseParam) : [] };
  }
  /* meta = { kind:'fn', fn } or { kind:'design', cls, ctor, methods:{name:sig} } */
  function parseMeta(opts) {
    if (opts.design) {
      const parts = opts.design.split(';').map(s => s.trim()).filter(Boolean);
      const ctor = parseCtor(parts[0]);
      const methods = {};
      parts.slice(1).forEach(p => { const s = parseSig(p); methods[s.name] = s; });
      return { kind: 'design', cls: ctor.name, ctor, methods, compare: opts.compare || 'exact' };
    }
    return { kind: 'fn', fn: parseSig(opts.sig), compare: opts.compare || 'exact' };
  }

  /* ---------- JS starter / C++ starter ---------- */
  function jsStarter(meta) {
    if (meta.kind === 'design') {
      let s = `class ${meta.cls} {\n  constructor(${meta.ctor.params.map(p => p.name).join(', ')}) {\n    \n  }\n`;
      for (const m of Object.values(meta.methods)) s += `\n  ${m.name}(${m.params.map(p => p.name).join(', ')}) {\n    \n  }\n`;
      return s + '}\n';
    }
    const f = meta.fn;
    const doc = f.params.map(p => ` * @param {${jsDocType(p.type)}} ${p.name}`).join('\n');
    return `/**\n${doc}${doc ? '\n' : ''} * @return {${jsDocType(f.ret)}}\n */\nfunction ${f.name}(${f.params.map(p => p.name).join(', ')}) {\n  \n}\n`;
  }
  function jsDocType(t) {
    if (t === 'void') return 'void';
    if (/^vector</.test(t)) return jsDocType(t.slice(7, -1)) + '[]';
    if (t === 'string' || t === 'char') return 'string';
    if (t === 'bool') return 'boolean';
    if (t === 'ListNode*') return 'ListNode';
    if (t === 'TreeNode*') return 'TreeNode';
    return 'number';
  }
  function cppStarter(meta) {
    if (meta.kind === 'design') {
      let s = `class ${meta.cls} {\npublic:\n    ${meta.cls}(${meta.ctor.params.map(p => p.raw).join(', ')}) {\n        \n    }\n`;
      for (const m of Object.values(meta.methods)) s += `\n    ${m.raw.replace(/;$/, '')} {\n        \n    }\n`;
      return s + '};\n';
    }
    return `class Solution {\npublic:\n    ${meta.fn.raw.replace(/;$/, '')} {\n        \n    }\n};\n`;
  }

  /* ---------- C++ program generation ---------- */
  const CPP_PRELUDE = `#include <algorithm>
#include <array>
#include <bitset>
#include <climits>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <functional>
#include <iomanip>
#include <iostream>
#include <list>
#include <map>
#include <numeric>
#include <queue>
#include <set>
#include <sstream>
#include <stack>
#include <string>
#include <tuple>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;
struct ListNode { int val; ListNode *next; ListNode() : val(0), next(nullptr) {} ListNode(int x) : val(x), next(nullptr) {} ListNode(int x, ListNode *n) : val(x), next(n) {} };
struct TreeNode { int val; TreeNode *left; TreeNode *right; TreeNode() : val(0), left(nullptr), right(nullptr) {} TreeNode(int x) : val(x), left(nullptr), right(nullptr) {} TreeNode(int x, TreeNode *l, TreeNode *r) : val(x), left(l), right(r) {} };
`;
  const CPP_HELPERS = `
static const long long DC_NUL = LLONG_MIN;
static ListNode* dc_list(const vector<int>& v, int pos = -1) { ListNode d; ListNode* t = &d; ListNode* at = nullptr; for (size_t i = 0; i < v.size(); ++i) { t->next = new ListNode(v[i]); t = t->next; if ((int)i == pos) at = t; } if (at) t->next = at; return d.next; }
static TreeNode* dc_tree(const vector<long long>& v) { if (v.empty() || v[0] == DC_NUL) return nullptr; TreeNode* r = new TreeNode((int)v[0]); queue<TreeNode*> q; q.push(r); size_t i = 1; while (!q.empty() && i < v.size()) { TreeNode* n = q.front(); q.pop(); if (i < v.size() && v[i] != DC_NUL) { n->left = new TreeNode((int)v[i]); q.push(n->left); } ++i; if (i < v.size() && v[i] != DC_NUL) { n->right = new TreeNode((int)v[i]); q.push(n->right); } ++i; } return r; }
static TreeNode* dc_find(TreeNode* r, int val) { if (!r) return nullptr; if (r->val == val) return r; TreeNode* a = dc_find(r->left, val); return a ? a : dc_find(r->right, val); }
static void dc_out(ostream& o, int x) { o << x; }
static void dc_out(ostream& o, long long x) { o << x; }
static void dc_out(ostream& o, unsigned int x) { o << x; }
static void dc_out(ostream& o, double x) { if (std::isnan(x) || std::isinf(x)) { o << "null"; return; } ostringstream s; s << setprecision(12) << x; o << s.str(); }
static void dc_out(ostream& o, bool x) { o << (x ? "true" : "false"); }
static void dc_str(ostream& o, const string& s) { o << '"'; for (unsigned char c : s) { if (c == '"') o << "\\\\\\""; else if (c == '\\\\') o << "\\\\\\\\"; else if (c == '\\n') o << "\\\\n"; else if (c == '\\t') o << "\\\\t"; else if (c < 32) { char b[8]; snprintf(b, sizeof b, "\\\\u%04x", c); o << b; } else o << c; } o << '"'; }
static void dc_out(ostream& o, const string& s) { dc_str(o, s); }
static void dc_out(ostream& o, char c) { dc_str(o, string(1, c)); }
static void dc_out(ostream& o, ListNode* h) { o << '['; int n = 0; while (h && n < 10000) { if (n++) o << ','; o << h->val; h = h->next; } o << ']'; }
static void dc_out(ostream& o, TreeNode* r) { vector<TreeNode*> all; if (r) { queue<TreeNode*> q; q.push(r); while (!q.empty() && all.size() < 20000) { TreeNode* n = q.front(); q.pop(); all.push_back(n); if (n) { q.push(n->left); q.push(n->right); } } } while (!all.empty() && !all.back()) all.pop_back(); o << '['; for (size_t i = 0; i < all.size(); ++i) { if (i) o << ','; if (all[i]) o << all[i]->val; else o << "null"; } o << ']'; }
template <class T> static void dc_out(ostream& o, const vector<T>& v) { o << '['; for (size_t i = 0; i < v.size(); ++i) { if (i) o << ','; dc_out(o, (T)v[i]); } o << ']'; }
`;

  function cppLit(type, v, ctx) {
    if (type === 'ListNode*') {
      if (v === null) return 'nullptr';
      if (Array.isArray(v)) return `dc_list(vector<int>{${v.join(',')}})`;
      return `dc_list(vector<int>{${v.vals.join(',')}}, ${v.pos == null ? -1 : v.pos})`;
    }
    if (type === 'TreeNode*') {
      if (v === null) return 'nullptr';
      if (v && typeof v === 'object' && !Array.isArray(v) && '$node' in v) {
        if (!ctx || !ctx.firstTree) throw new Error('$node needs an earlier TreeNode* argument');
        return `dc_find(${ctx.firstTree}, ${v.$node})`;
      }
      return `dc_tree(vector<long long>{${v.map(x => x === null ? 'DC_NUL' : x).join(',')}})`;
    }
    const vm = type.match(/^vector<(.+)>$/);
    if (vm) return `${type}{${v.map(e => cppLit(vm[1], e, ctx)).join(',')}}`;
    switch (type) {
      case 'int': return String(v);
      case 'long long': return `${v}LL`;
      case 'unsigned int': case 'uint32_t': return `${v}u`;
      case 'double': case 'float': return Number.isInteger(v) ? v + '.0' : String(v);
      case 'bool': return v ? 'true' : 'false';
      case 'char': return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
      case 'string': return `string(${JSON.stringify(v)})`;
    }
    throw new Error('Unsupported type: ' + type);
  }
  function cppArgs(params, args, prefix) {
    const ctx = { firstTree: null }; const decl = []; const names = [];
    params.forEach((p, i) => {
      const n = prefix + i;
      decl.push(`${p.type} ${n} = ${cppLit(p.type, args[i], ctx)};`);
      if (p.type === 'TreeNode*' && !ctx.firstTree) ctx.firstTree = n;
      names.push(n);
    });
    return { decl: decl.join(' '), names: names.join(', ') };
  }
  const MARK = '@@DCR@@';
  function cppProgram(meta, tests, userCode) {
    let main = 'int main() {\n';
    tests.forEach((t) => {
      if (meta.kind === 'fn') {
        const f = meta.fn, a = cppArgs(f.params, t.in, 'a');
        main += `  { ${a.decl} Solution dc_s; `;
        if (f.ret === 'void') main += `dc_s.${f.name}(${a.names}); cout << "\\n${MARK}"; dc_out(cout, a0); cout << endl; }\n`;
        else main += `auto dc_r = dc_s.${f.name}(${a.names}); cout << "\\n${MARK}"; dc_out(cout, dc_r); cout << endl; }\n`;
      } else {
        main += `  { ${meta.cls}* dc_o = nullptr; ostringstream dc_b; dc_b << '[';\n`;
        t.ops.forEach((op, i) => {
          if (i === 0) { const a = cppArgs(meta.ctor.params, t.args[0], 'c'); main += `    { ${a.decl} dc_o = new ${meta.cls}(${a.names}); dc_b << "null"; }\n`; return; }
          const m = meta.methods[op]; if (!m) throw new Error('Unknown method ' + op);
          const a = cppArgs(m.params, t.args[i], 'p');
          main += m.ret === 'void' ? `    { ${a.decl} dc_o->${op}(${a.names}); dc_b << ",null"; }\n`
            : `    { ${a.decl} auto dc_r = dc_o->${op}(${a.names}); dc_b << ','; dc_out(dc_b, dc_r); }\n`;
        });
        main += `    dc_b << ']'; cout << "\\n${MARK}" << dc_b.str() << endl; }\n`;
      }
    });
    main += '  return 0;\n}\n';
    const head = CPP_PRELUDE + '// ---- your code ----\n';
    return { source: head + userCode + '\n// ---- test driver ----\n' + CPP_HELPERS + main, offset: head.split('\n').length - 1 };
  }
  /* Split program stdout into per-test results and the user's own prints. */
  function parseCppOutput(stdout) {
    const results = [], logs = [];
    for (const line of stdout.split('\n')) {
      if (line.startsWith(MARK)) results.push(line.slice(MARK.length));
      else if (line !== '') logs.push(line);
    }
    return { results, logs: logs.join('\n') };
  }

  /* ---------- JS runtime (evaluated inside a worker or a vm context) ---------- */
  const JS_RUNTIME = String.raw`
function ListNode(val, next) { this.val = (val === undefined ? 0 : val); this.next = (next === undefined ? null : next); }
function TreeNode(val, left, right) { this.val = (val === undefined ? 0 : val); this.left = (left === undefined ? null : left); this.right = (right === undefined ? null : right); }
var __dc = (function () {
  function toList(v) {
    if (v === null) return null;
    var vals = Array.isArray(v) ? v : v.vals, pos = Array.isArray(v) ? -1 : (v.pos == null ? -1 : v.pos);
    var d = new ListNode(0), t = d, at = null;
    for (var i = 0; i < vals.length; i++) { t.next = new ListNode(vals[i]); t = t.next; if (i === pos) at = t; }
    if (at) t.next = at;
    return d.next;
  }
  function fromList(h) { var a = []; while (h && a.length < 10000) { a.push(h.val); h = h.next; } return a; }
  function toTree(v) {
    if (!v || !v.length || v[0] === null) return null;
    var r = new TreeNode(v[0]), q = [r], i = 1, qi = 0;
    while (qi < q.length && i < v.length) {
      var n = q[qi++];
      if (i < v.length && v[i] !== null) { n.left = new TreeNode(v[i]); q.push(n.left); } i++;
      if (i < v.length && v[i] !== null) { n.right = new TreeNode(v[i]); q.push(n.right); } i++;
    }
    return r;
  }
  function fromTree(r) {
    var all = []; if (r) { var q = [r], qi = 0; while (qi < q.length && all.length < 20000) { var n = q[qi++]; all.push(n); if (n) { q.push(n.left); q.push(n.right); } } }
    while (all.length && !all[all.length - 1]) all.pop();
    return all.map(function (n) { return n ? n.val : null; });
  }
  function find(r, val) { if (!r) return null; if (r.val === val) return r; return find(r.left, val) || find(r.right, val); }
  function conv(params, args) {
    var out = [], firstTree = null;
    for (var i = 0; i < params.length; i++) {
      var t = params[i].type, v = args[i];
      if (t === 'ListNode*') out.push(toList(v));
      else if (t === 'TreeNode*') {
        if (v && typeof v === 'object' && !Array.isArray(v) && '$node' in v) out.push(find(firstTree, v.$node));
        else { var tr = toTree(v); if (firstTree === null) firstTree = tr; out.push(tr); }
      } else out.push(v === undefined ? v : JSON.parse(JSON.stringify(v)));
    }
    return out;
  }
  function back(type, v) {
    if (type === 'ListNode*') return fromList(v);
    if (type === 'TreeNode*') return fromTree(v);
    return v;
  }
  function ser(v) { var s = JSON.stringify(v === undefined ? null : v); return s === undefined ? 'null' : s; }
  function lookup(name) {
    var g = typeof globalThis !== 'undefined' ? globalThis : this;
    if (g && g['__dcx_' + name] !== undefined) return g['__dcx_' + name];
    try { return (0, eval)(name); } catch (e) { return undefined; }
  }
  function run(meta, tests) {
    var res = [];
    if (meta.kind === 'fn') {
      var f = meta.fn, fn = lookup(f.name);
      if (typeof fn !== 'function') return { fatal: 'Define a function named ' + f.name + '.' };
      tests.forEach(function (t) {
        try {
          var a = conv(f.params, t.in), r = fn.apply(null, a);
          if (r && typeof r.then === 'function') throw new Error('Return a value, not a Promise.');
          res.push({ got: ser(f.ret === 'void' ? back(f.params[0].type, a[0]) : back(f.ret, r)) });
        } catch (e) { res.push({ err: String(e && e.stack ? e.name + ': ' + e.message : e) }); }
      });
    } else {
      var C = lookup(meta.cls);
      if (typeof C !== 'function') return { fatal: 'Define a class named ' + meta.cls + '.' };
      tests.forEach(function (t) {
        try {
          var o = null, out = [];
          t.ops.forEach(function (op, i) {
            if (i === 0) { o = new (Function.prototype.bind.apply(C, [null].concat(conv(meta.ctor.params, t.args[0]))))(); out.push(null); return; }
            var m = meta.methods[op]; if (typeof o[op] !== 'function') throw new Error('Method ' + op + ' is missing.');
            var r = o[op].apply(o, conv(m.params, t.args[i]));
            out.push(m.ret === 'void' ? null : back(m.ret, r));
          });
          res.push({ got: ser(out) });
        } catch (e) { res.push({ err: String(e && e.stack ? e.name + ': ' + e.message : e) }); }
      });
    }
    return { results: res };
  }
  return { run: run };
})();
`;

  /* ---------- comparison ---------- */
  function key(v) { return JSON.stringify(v); }
  function normalize(mode, v) {
    if (mode === 'unordered' && Array.isArray(v)) return v.slice().sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    if (mode === 'nested' && Array.isArray(v)) return normalize('unordered', v.map(x => Array.isArray(x) ? normalize('unordered', x) : x));
    return v;
  }
  function deepEq(a, b, tol) {
    if (typeof a === 'number' && typeof b === 'number') return tol ? Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b)) : a === b;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => deepEq(x, b[i], tol));
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const ka = Object.keys(a), kb = Object.keys(b);
      return ka.length === kb.length && ka.every(k => deepEq(a[k], b[k], tol));
    }
    return a === b;
  }
  function judge(mode, expected, gotText) {
    let got; try { got = JSON.parse(gotText); } catch { return false; }
    return deepEq(normalize(mode, got), normalize(mode, expected), mode === 'float');
  }

  /* ---------- pretty printing of inputs ---------- */
  function show(v) { return JSON.stringify(v).replace(/,/g, ', '); }
  function describeInput(meta, t) {
    if (meta.kind === 'fn') return meta.fn.params.map((p, i) => `${p.name} = ${show(t.in[i])}`).join(', ');
    return `${show(t.ops)}\n${show(t.args)}`;
  }

  const api = { parseSig, parseMeta, jsStarter, cppStarter, cppProgram, parseCppOutput, JS_RUNTIME, judge, normalize, describeInput, show, MARK };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DCJudge = api;
})(typeof self !== 'undefined' ? self : this);
