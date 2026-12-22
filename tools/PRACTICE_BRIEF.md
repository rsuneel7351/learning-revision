# Writer brief: DSA Practice Lab pages

You write pages of the "DSA Practice Lab" track of CrackStack, a static HTML interview handbook. Read `tools/BRIEF.md` and `AUTHORING.md` first: every rule there applies (page skeleton, flat `<main class="doc">`, escaping `<` as `&lt;` in normal HTML code blocks, no em dashes, plain English, accuracy). This brief adds the problem format.

## Goal

The reader wants to become able to solve **any LeetCode easy or medium problem** by recognising the pattern. So each page teaches one pattern family deeply and then drills it with the most important problems. For every problem the reader gets: a clear statement, examples, hints, an in-page code editor (JavaScript and C++) that runs real tests, the algorithm explained step by step, an **animated dry run**, and verified solutions in both languages with complexity.

## Page shape

1. `page-head` (kicker "DSA Practice · <pattern family>").
2. `<h2>` "How to recognise this pattern": signals in the problem text, a decision `flow`, the core idea with an analogy, and a **visual of the algorithm** (a `trace` dry run of the template on a small input, plus `flow`/figures as useful).
3. `<h2>` "The template": the reusable code template in JavaScript and C++ (normal `<pre><code class="lang-js">` and `lang-cpp` blocks, HTML-escaped), with line-by-line explanation and complexity. Variants of the pattern each get an `<h3>`.
4. One `<h2>` per sub-pattern group with its problems (for example "Fixed-size window", "Variable-size window"). Order problems easy to medium. A few hard ones only where they teach a must-know idea.
5. `<h2>` "Pattern recognition drill": `quiz` items where a short problem description is given and the reader picks the pattern.
6. `<h2>` "Common mistakes and edge cases" with `trap` callouts.
7. `<h2>` "One-page revision sheet": `revise` box + a table: problem, key idea in one line, time, space.

Each `<h2>` section ends with a `revise` box, as in AUTHORING.md.

## Problem block format (exact)

```html
<div class="problem" data-id="two-sum" data-level="easy" data-pattern="Hash map: complement lookup"
     data-sig="vector&lt;int&gt; twoSum(vector&lt;int&gt;&amp; nums, int target)" data-compare="unordered">
<h3>Two Sum <small class="dim">(LeetCode 1)</small></h3>
<p>Problem statement in YOUR OWN WORDS (never copy LeetCode text). State input, output, constraints that matter.</p>
<script type="application/json" data-kind="tests">[
 {"in": [[2,7,11,15], 9], "out": [0,1], "why": "optional HTML explanation shown under Example 1"},
 {"in": [[3,2,4], 6], "out": [1,2]}
]</script>
<script type="text/plain" data-kind="sol-js">
function twoSum(nums, target) {
  ...
}
</script>
<script type="text/plain" data-kind="sol-cpp">
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        ...
    }
};
</script>
<details class="hint"><summary>Hint 1</summary><p>Gentle nudge.</p></details>
<details class="hint"><summary>Hint 2</summary><p>Stronger nudge.</p></details>
<details class="sol"><summary>Solution: algorithm, dry run and code</summary>
  <h4>Intuition</h4><p>…</p>
  <h4>Brute force first</h4><p>… and its complexity, and why it is too slow.</p>
  <h4>Algorithm</h4><ol class="steps"><li>…</li></ol>
  <h4>Dry run</h4>
  <div class="trace" data-title="Dry run: nums = [2,7,11,15], target = 9"> … see below … </div>
  <div class="sol-code-here"></div>
  <h4>Complexity</h4><p>Time O(n), space O(n), with the reason.</p>
  <h4>Edge cases and follow-ups</h4><ul><li>…</li></ul>
</details>
</div>
```

Rules:
- In `data-sig` and `data-design` write `<` as `&lt;`, `>` as `&gt;` and `&` as `&amp;` (they are HTML attributes; the browser and the verifier decode them). The checker fails the page otherwise.
- `data-id`: unique across the whole site, kebab-case (use the LeetCode slug).
- `data-level`: `easy`, `medium` or `hard`.
- The **engine** renders Examples from the first two tests, the editor (with auto-generated starter code from the signature), the test runner, and the solution code tabs (placed where `<div class="sol-code-here"></div>` is). Do not write starter code or example blocks yourself.
- Script contents are raw text: do **not** HTML-escape code inside `<script>` blocks. Never write `</script` inside them.
- Inside normal HTML (statement, explanation) escape `<` as `&lt;`.
- JavaScript solution: a top-level `function name(...)` (or `class Name` for design problems). C++ solution: `class Solution { public: ... };` (or the design class). Standard headers and `using namespace std;` are already included. `ListNode` and `TreeNode` are predefined (LeetCode definitions) in both languages: do not redefine them.
- Tests: 6 to 10 per problem, including edge cases (empty input, single element, duplicates, negatives, all same, large values where relevant). Keep inputs small enough to read. The first two tests are shown as examples.

### Supported signature types (`data-sig` is a C++ signature)

`int`, `long long`, `double`, `bool`, `char`, `string`, `vector<T>` of any of these (nested allowed, e.g. `vector<vector<int>>`, `vector<vector<char>>`, `vector<string>`), `ListNode*`, `TreeNode*`, return `void`.
- JSON test values: numbers, booleans, strings (a `char` is a one-letter string), arrays.
- `ListNode*`: an array `[1,2,3]`; a list with a cycle: `{"vals":[3,2,0,-4],"pos":1}`.
- `TreeNode*`: LeetCode level order with `null`, e.g. `[3,9,20,null,null,15,7]`. A parameter that must be a node inside the first tree argument (like LCA's `p`, `q`): `{"$node": 5}` (node values must be unique then).
- Returning `ListNode*` / `TreeNode*`: expected output is the array form.
- `void` functions (in-place): the expected output is the **first argument** after the call.
- `double` results: use `data-compare="float"`.
- Answers in any order: `data-compare="unordered"` (top-level array order ignored) or `data-compare="nested"` (inner arrays and outer order ignored, e.g. subsets, group anagrams, 3Sum).
- Not supported: graph node objects, random pointers, `pair`, maps, `unordered_map` parameters. Use an edge list or adjacency list as `vector<vector<int>>` instead, or skip the problem.
- If a problem has several valid answers that none of the compare modes accept, change the output to a canonical form (for example "return the length" or "return sorted") and say so in the statement.

### Design problems (classes)

```html
<div class="problem" data-id="min-stack" data-level="medium" data-pattern="Stack with extra state"
     data-design="MinStack(); void push(int val); void pop(); int top(); int getMin()">
<script type="application/json" data-kind="tests">[
 {"ops": ["MinStack","push","push","getMin","pop","top"], "args": [[],[-2],[0],[],[],[]], "out": [null,null,null,-2,null,-2]}
]</script>
```
`data-design` = constructor, then method signatures, `;`-separated. Output has `null` for the constructor and for `void` methods.

## Dry run (`trace`) format: required for every problem

```html
<div class="trace" data-title="Dry run: nums = [2,7,11,15], target = 9" data-speed="1600">
<script type="application/json">{
  "lang": "js",
  "code": ["function twoSum(nums, target) {", "  const seen = new Map();", "  …"],
  "steps": [
    {"line": 3, "arrays": {"nums": [2,7,11,15]}, "ptr": {"nums": {"i": 0}}, "hi": {"nums": [0]},
     "vars": {"target": 9, "seen": "{}"}, "note": "i = 0: need = 9 − 2 = 7. 7 is not in seen."},
    {"line": 5, "ptr": {"nums": {"i": 0}}, "vars": {"seen": "{2→0}"}, "note": "Store 2 → index 0."},
    {"line": 4, "ptr": {"nums": {"i": 1}}, "ok": {"nums": [0,1]}, "vars": {"need": 2}, "note": "need = 2 is in seen at index 0. Return [0, 1]."}
  ]
}</script>
</div>
```
- `code`: the algorithm's lines (usually the JS solution, kept short). `line` (1-based, or an array of lines) highlights the current line.
- `arrays`: name → array (or string, drawn as characters). Inherited by later steps until replaced, so only send it when it changes.
- `grids`: name → 2D array (DP tables, matrices, grids). Inherited. Optional `"rowLabels": {"dp": [...]}`, `"colLabels": {...}` at top level.
- `ptr`: name → `{label: index}` pointers drawn above cells (`i`, `j`, `l`, `r`, `mid`, `slow`, `fast`, `top`). An index past the end is shown as a ghost cell. Not inherited: repeat every step.
- Cell colours, not inherited: `hi` (current, blue), `ok` (green), `bad` (red), `dim` (faded, e.g. outside the window): name → list of indices, or `[r,c]` pairs for grids.
- `vars`: name → value (number, string, or short JSON). Merged into previous vars; set a var to `null` to remove it; `"vars": null` clears all. Show maps/sets/stacks as short strings like `"{2→0, 7→1}"`, or as an extra array.
- `note`: HTML, one or two sentences that **explain why** this step happens, not only what.
- Stacks, queues, heaps, linked lists, recursion stacks: draw them as arrays (for example `"stack (bottom→top)": [..]`, `"list": [1,2,3]` with `ptr` `prev`/`curr`). Trees: draw as level-order array with `null`, plus `ptr` on the current node index, and explain in the note.
- Use a small input (the first example usually), 6 to 25 steps, covering every interesting branch.
- **Generate steps with a script, do not hand-write them.** Write a Node script in `/private/tmp/` that runs an instrumented copy of the algorithm and prints the JSON, then paste the output. This keeps the dry run exactly faithful to the code. Delete the script afterwards.

## Verify (mandatory)

```bash
node tools/verify-problems.mjs practice/<your-page>.html   # runs JS + C++ solutions (local clang++) on all tests, checks structure
node tools/check.mjs practice/<your-page>.html             # page structure
```
Every problem must print `ok`. A failing solution is never acceptable: fix the solution or the expected output (work out the expected output by running a trusted brute force, not by guessing). Then report.

## Targets per page

- 12 to 18 problems, mostly easy and medium, covering the classic must-do problems for the pattern.
- Every problem: statement in your own words, 6+ tests, 2 hints, intuition, brute force, algorithm steps, animated dry run, JS + C++ solutions, complexity, edge cases and one follow-up question.
- At least one extra `trace` of the template itself and a `flow` for recognition.
- No Q&A count target on these pages (the checker relaxes it), but add a few `details.qa` theory questions with cross-questions where they help ("why does the window never move left?").

## Report

One line per file: path, problem count, verify result line, check result line. Then any doubts. Under 100 words.
