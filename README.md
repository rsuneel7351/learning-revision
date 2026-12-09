# CrackStack: Full-Stack + AI Interview Handbook

A static, offline-capable handbook for frontend, backend, full-stack, software-engineer and AI-engineer interviews, from fresher level to about 3 years of experience.

Tracks: JavaScript/TypeScript/Web, React, Next.js, Vue & Nuxt, Node.js, MongoDB, PostgreSQL, Redis, System Design, Git/Docker/DevOps, Generative AI, AI Agents, DSA, Interview Playbook.

Every page has step-through flows, sequence diagrams, 3D layer stacks, interactive labs, interview questions with cross-questions, predict-the-output puzzles, practice tasks with solutions, and a revision box per section. Pages also offer flashcards, revision mode, level filters, full-text search and progress tracking (stored in your browser).

## Read locally

Pages fetch each other for search, so use a local server rather than opening files directly:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy on GitHub Pages

1. Push this folder to a GitHub repository (the folder root must contain `index.html`).
2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Choose your branch (for example `main`) and folder `/ (root)`, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

`.nojekyll` is included so GitHub serves every file as-is. No build step is needed.

## Project layout

```
index.html            home, roadmap, study plans
assets/style.css      all styles (dark and light themes)
assets/nav.js         list of tracks and pages (drives sidebar, search, progress)
assets/app.js         shell, search, flashcards, revision mode, visuals engine
<track>/*.html        content pages
AUTHORING.md          how to write or edit a page
tools/check.mjs       validator: node tools/check.mjs [file.html]
```

## Add or edit a page

Follow `AUTHORING.md`, add the page to `assets/nav.js`, then run `node tools/check.mjs <file>`.
