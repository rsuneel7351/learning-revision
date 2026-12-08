# Authoring guide for CrackStack pages

Every content page is plain HTML. `assets/app.js` builds the header, sidebar, table of contents, progress ticks, search, flashcards, revision mode, syntax highlighting and all interactive visuals from the markup below. You write markup only. No build step, no CDN, no external links to JS or CSS.

## 1. Page skeleton (copy exactly; pages live one folder deep)

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hooks · React · CrackStack</title>
<link rel="stylesheet" href="../assets/style.css">
</head>
<body>
<main class="doc">

<header class="page-head">
  <span class="kicker">React · Phase 2</span>
  <h1>React Hooks</h1>
  <p class="lead">One or two sentences: what this page makes you able to do.</p>
  <div class="meta"><span>⏱ 3 sessions</span><span>Level: scratch → senior</span><span>Prereq: Phase 1</span></div>
</header>

<h2>First topic</h2>
<p>…</p>

</main>
<script src="../assets/nav.js"></script>
<script src="../assets/app.js"></script>
</body>
</html>
```

Hard rules:

- Everything inside `<main class="doc">` is **flat**: `h2`, `h3`, `p`, lists, tables and the components below are direct children. Never wrap content in `<section>`, `<article>` or layout `<div>`s. (Revision mode and progress ticks depend on this.)
- One `<h2>` per topic (it becomes a TOC entry with a "Mark done" tick). Use `<h3>` for sub-topics. Do not put ids on headings; they are generated.
- **Escape code.** Inside `<pre><code>` every `<` must be `&lt;` and every `&` must be `&amp;` (`>` may stay). JSX, generics, HTML and `&&` are the usual offenders. `node tools/check.mjs <file>` fails the page otherwise.
- Do not use em dash characters. Use commas, colons or full stops.
- No emoji in headings. No external images. Draw with the components or inline SVG.
- Write for a reader who will read nothing else: define every term the first time it appears.

## 2. Code

```html
<pre><code class="lang-jsx">function App() {
  return &lt;h1&gt;Hello&lt;/h1&gt;;
}</code></pre>
```

Languages with highlighting: `js jsx ts tsx json vue py sql bash yaml docker html css go`. Use `lang-text` for plain output. Keep lines under about 90 characters. Inline code uses `<code>`.

## 3. Callouts (use them; revision mode shows `key`, `trap`, `say`, `revise`)

```html
<div class="analogy"><p>Everyday comparison that makes the idea click.</p></div>
<div class="key"><p>The one idea of this section.</p></div>
<div class="note"><p>Side information.</p></div>
<div class="tip"><p>Practical advice from production.</p></div>
<div class="warn"><p>A real bug people ship.</p></div>
<div class="trap"><p>What the interviewer baits you into saying wrong, and the right answer.</p></div>
<div class="say"><p>A 20 to 40 second spoken answer, first person, the way a strong candidate says it.</p></div>
<div class="revise"><h4>Revise in 60 seconds</h4><ul><li>Fact one.</li><li>Fact two.</li></ul></div>
```

Every `<h2>` section ends with a `revise` box (4 to 8 bullets).

## 4. Interview questions with cross-questions

```html
<details class="qa" data-level="basic">
  <summary>What is the virtual DOM?</summary>
  <p>Answer in the three-layer shape: what it is, how it works underneath, when it does not help.</p>
  <pre><code class="lang-js">// code if useful</code></pre>
  <details class="cross">
    <summary>So is the virtual DOM faster than the real DOM?</summary>
    <p>Answer to the follow-up.</p>
    <details class="cross"><summary>Then why does Svelte not need one?</summary><p>…</p></details>
  </details>
  <details class="cross"><summary>A second, independent follow-up?</summary><p>…</p></details>
</details>
```

- `data-level` is `basic`, `mid` or `senior`. All three must appear on every page.
- A cross-question is what the interviewer asks **after** your answer: "why", "what if", "how would you prove it", "what breaks at scale". Most `qa` blocks should carry one to three; nest to show a chain.
- The `summary` is the question only. Never put the answer in it.

## 5. Practice

```html
<div class="predict">
  <pre><code class="lang-js">console.log(1); setTimeout(() =&gt; console.log(2)); Promise.resolve().then(() =&gt; console.log(3));</code></pre>
  <details><summary>Show output and why</summary><p><code>1 3 2</code> because …</p></details>
</div>

<div class="task" data-level="medium">
  <h4>Build a debounced search box</h4>
  <p>Requirements as a short list. State inputs, outputs, edge cases.</p>
  <details class="sol"><summary>Solution and explanation</summary>
    <pre><code class="lang-jsx">// complete, runnable solution</code></pre>
    <p>Why it works, complexity, what an interviewer asks next.</p>
  </details>
</div>

<div class="quiz">
  <p>Which hook runs synchronously after DOM mutations but before paint?</p>
  <ul><li>useEffect</li><li data-correct>useLayoutEffect</li><li>useMemo</li><li>useInsertionEffect only</li></ul>
  <p class="why">Explanation shown after the reader clicks.</p>
</div>

<div class="scenario">
  <h4>The dashboard freezes when the user types in the filter</h4>
  <p><b>Situation:</b> … <b>How to investigate:</b> … <b>Fix:</b> … <b>What to say:</b> …</p>
</div>
```

`task` levels: `easy`, `medium`, `hard`. Solutions must be complete and correct, never "left as an exercise".

## 6. Visuals (at least one per h2 section where a process, structure or comparison exists)

### 6.1 Step-through flow (processes, lifecycles, pipelines)

```html
<div class="flow" data-title="What happens when you call setState">
  <div class="step">setState called<p>Caption shown when this step is active. HTML allowed.</p></div>
  <div class="step">Update queued<p>…</p></div>
  <div class="step">Render phase<p>…</p></div>
  <div class="step">Commit phase<p>…</p></div>
</div>
```

Add `data-dir="v"` for a vertical flow (use when there are more than 6 steps or long labels). Step labels: 1 to 4 words. Captions: 1 to 3 sentences.

### 6.2 Sequence diagram (who talks to whom, in order)

```html
<div class="seq" data-actors="Browser|Next.js server|Database" data-title="SSR request">
  <div class="msg" data-from="0" data-to="1">GET /products</div>
  <div class="msg" data-from="1" data-to="2">SELECT * FROM products</div>
  <div class="msg ret" data-from="2" data-to="1">rows</div>
  <div class="msg" data-from="1">render HTML (a note on one lifeline: omit data-to)</div>
  <div class="msg ret" data-from="1" data-to="0">HTML + JS</div>
</div>
```

Actors are `|` separated, indexed from 0. `ret` draws a dashed reply. Keep messages under 45 characters. Use 2 to 5 actors.

### 6.3 3D layer stack (architecture layers, memory layout, OSI-style stacks)

```html
<div class="stack3d" data-title="Where your React code sits">
  <div class="layer"><b>Your components</b><span>Description shown when selected.</span></div>
  <div class="layer"><b>React reconciler</b><span>…</span></div>
  <div class="layer"><b>Renderer (react-dom)</b><span>…</span></div>
  <div class="layer"><b>Browser DOM</b><span>…</span></div>
</div>
```

First layer is the top. 3 to 7 layers. Optional `data-color="#hex"` per layer.

### 6.4 Tree (component trees, folder structures, B-trees, call trees)

```html
<ul class="tree">
  <li><b>App</b>
    <ul>
      <li><span>Header</span></li>
      <li><span>ProductList</span> <i>re-renders</i>
        <ul><li><span>ProductCard</span></li></ul>
      </li>
    </ul>
  </li>
</ul>
```

`<b>` = highlighted node, `<span>` = normal node, `<i>` = annotation.

### 6.5 Comparison table, cards, numbered steps

```html
<table>
  <tr><th>Aspect</th><th>SSR</th><th>SSG</th></tr>
  <tr><td>When HTML is built</td><td>Per request</td><td>At build</td></tr>
</table>

<div class="cards">
  <div class="card"><h4>Title</h4><p>Text.</p></div>
</div>

<ol class="steps"><li><b>Step:</b> text</li></ol>
```

### 6.6 Inline SVG figure (anything the components cannot draw)

```html
<figure class="fig">
  <svg viewBox="0 0 640 220" width="640" role="img" aria-label="Describe the picture">
    <rect class="svg-box" x="20" y="40" width="160" height="60" rx="10"/>
    <text class="svg-txt" x="100" y="75" text-anchor="middle">Call stack</text>
    <path class="svg-flow" d="M180 70 H300"/>
    <rect class="svg-acc" x="300" y="40" width="160" height="60" rx="10"/>
  </svg>
  <figcaption>One-line caption.</figcaption>
</figure>
```

Use only these classes so both themes work: `svg-box`, `svg-acc`, `svg-ok`, `svg-warn`, `svg-bad` (shapes), `svg-txt`, `svg-dim` (text), `svg-line` (static line), `svg-flow` (animated dashed line), `svg-head` (arrow head fill), `pulse` (attention animation). Never hard-code text colours. Keep viewBox width at or under 700.

### 6.7 Lab: a custom interactive simulation (one or two per page, where it truly teaches)

```html
<div class="lab" id="lab-eventloop">
  <div class="viz-head"><span>Event loop simulator</span><span class="sp"></span><button class="btn" data-run>Run</button></div>
  <div class="lab-body">
    <div class="lanes">
      <div class="lane"><b>Call stack</b></div>
      <div class="lane"><b>Microtasks</b></div>
      <div class="lane"><b>Macrotasks</b></div>
    </div>
    <div class="lab-out"></div>
  </div>
</div>
<script>
(() => {
  const root = document.getElementById('lab-eventloop');
  // Vanilla JS only. Scope everything inside this IIFE and inside `root`.
})();
</script>
```

Helpers available: `.btn`, `.btn.pri`, `.lab-row`, `.lab-out` (monospace output), `.pill` / `.pill.hot` (tokens that light up), `.lanes` / `.lane` (columns). The `<script>` goes directly after its lab, inside `<main>`. Good labs: event loop stepper, closure scope viewer, re-render highlighter, B-tree index lookup, LRU cache, token-bucket rate limiter, consistent-hash ring, tokenizer, cosine-similarity retrieval, agent loop stepper.

## 7. Required shape of every page

1. `page-head`.
2. A short "What you will be able to do" list and a map of the page (a `flow` or `tree`).
3. 8 to 14 `<h2>` topic sections. Each one, in order: analogy or plain-words intro, precise explanation from zero, a visual, code, `key` / `trap` / `say` callouts where they fit, 3 to 6 `qa` blocks with cross-questions, at least one `predict` or `task`, and a closing `revise` box.
4. An `<h2>Interview question bank</h2>` near the end: at least 15 more `qa` blocks mixing all three levels, including scenario questions.
5. An `<h2>Practice set</h2>`: `predict`, `task` and `quiz` items with full solutions.
6. An `<h2>One-page revision sheet</h2>`: a `revise` box plus a summary table for the whole page.

Targets per page: 35+ Q&A, 25+ cross-questions, 8+ visuals, 12+ practice items, 1,200 to 2,500 lines.

## 8. Validate

```bash
node tools/check.mjs react/02-hooks.html
```

Fix every `ERROR`. Treat `warn` lines as a to-do list.
