# Writer brief for CrackStack pages

You are writing pages of CrackStack, a static HTML interview-preparation handbook in this repository. It will be deployed on GitHub Pages.

## The reader

A developer preparing for interviews for frontend, backend, full-stack, software-engineer and AI-engineer roles, from fresher level up to about 3 years of industry experience. They have decided to read **nothing except this handbook**. So each page must:

- teach every topic from zero (assume the term has never been seen) up to the depth a strong 3-year engineer has,
- show how things flow with visuals they can step through,
- drill with interview questions **and the cross-questions an interviewer asks after the first answer**,
- give practice problems with complete, correct solutions,
- end every section with a fast revision box.

The reader may not be a native English speaker. Use plain, direct English, short sentences and simple words. No filler, no hype, no em dash characters.

## Before writing

Read `AUTHORING.md` at the repository root completely. It defines the exact page skeleton, every component and the required shape of a page. Follow it strictly. Look at `index.html` to see the components in use.

## Rules

1. Create only the files assigned to you, at the exact paths given. Do not edit `assets/`, `index.html`, `tools/`, `AUTHORING.md` or any other page.
2. Write each page in several chunks. Create the file with the first chunk (about 300 to 450 lines) using the Write tool, then append later chunks with Bash: `cat >> path/file.html <<'HTML_EOF'` … `HTML_EOF` (quoted heredoc so nothing is expanded). Never try to emit a whole page in one tool call. The last chunk closes `</main>`, adds the two script tags and closes `</body></html>`.
3. After finishing each page run `node tools/check.mjs <path>`. Fix every ERROR. Work through the warnings until the page meets the targets: 35+ Q&A, 25+ cross-questions, 8+ visuals, 12+ practice items, 1,200+ lines. Depth and correctness beat raw length: do not pad.
4. Accuracy is the top priority. The date is December 2026. Describe current stable behaviour. If you are not sure of a version-specific detail, explain it in version-neutral terms or say which version introduced it only when you are sure. Never invent APIs, flags or numbers.
5. All code must be correct and runnable as shown (given the obvious imports). Escape `<` as `&lt;` and `&` as `&amp;` inside code blocks.
6. Each page needs at least one `lab` (custom interactive simulation in vanilla JS) that truly helps understanding. Its script must be self-contained in an IIFE, must not throw, and must not use external resources. Extract it mentally and check the logic. Lab scripts are the one place raw `<` is fine (inside `<script>`), but never write the literal text `</script>` inside a script string.
7. Answers follow three layers: what it is in one sentence, how it works underneath, when you would not use it or what the trade-off is.
8. Cross-questions must be real follow-ups ("why", "what if", "how would you debug or prove that", "what breaks at scale", "how is this different from X"), not rewordings.
9. Mix levels: `basic`, `mid` and `senior` questions on every page. Include scenario and debugging questions from real production work.
10. No links to outside websites. Cross-link to other handbook pages only with relative paths that exist in `assets/nav.js`.

## Final report

Reply with one line per file: path, line count and the first line of `node tools/check.mjs` output for it. Then list any facts you were unsure about. Keep the report under 120 words.
