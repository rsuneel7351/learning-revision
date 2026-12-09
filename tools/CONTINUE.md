# Continuing a truncated page

A previous writer stopped partway through this page because of a usage limit. Your job is to finish it.

1. Read `tools/BRIEF.md` and `AUTHORING.md` and follow them.
2. Read the existing page fully. Match its voice, depth, sample data and naming.
3. Look at the last 40 lines. The file ends mid-content. Find the last complete, well-formed block (closed `</details>`, `</div>`, `</pre>`, `</table>`, closed `<script>` etc.). If the tail is cut in the middle of a block, delete only the broken tail with a small Python or Node script (never rewrite the earlier content), then continue from that point.
4. Append the remaining sections with `cat >> file <<'HTML_EOF'` chunks (quoted heredoc). Do not duplicate any h2 that already exists.
5. The last chunk closes `</main>`, adds `<script src="../assets/nav.js"></script>` and `<script src="../assets/app.js"></script>`, then `</body></html>`.
6. Run `node tools/check.mjs <path>` until there are no ERRORs, then clear the warnings where the content justifies it.
7. Do not touch any other file. Do not run git.

Final report: path, line count, first line of the checker output, and any facts you were unsure about. Under 100 words.
