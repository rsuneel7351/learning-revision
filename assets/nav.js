/* Site manifest: every track and page. The sidebar, search, prev/next and progress all read this. */
window.DC_SITE = { name: 'CrackStack', tag: 'Full-Stack + AI Interview Handbook' };
window.DC_NAV = [
  { id: 'js', title: 'JavaScript, TypeScript & Web', mono: 'JS', color: '#f7df1e',
    blurb: 'The base every round tests: closures, event loop, TS, browser, HTML/CSS.',
    pages: [
      { f: 'js/01-js-core.html', t: 'JS Core: scope, closures, this, prototypes' },
      { f: 'js/02-async-event-loop.html', t: 'Async JS & the Event Loop' },
      { f: 'js/03-modern-js-patterns.html', t: 'Modern JS, Patterns & Polyfills' },
      { f: 'js/04-typescript.html', t: 'TypeScript' },
      { f: 'js/05-browser-web-platform.html', t: 'Browser, HTTP & Web Platform' },
      { f: 'js/06-html-css.html', t: 'HTML & CSS' }
    ] },
  { id: 'react', title: 'React', mono: 'Re', color: '#61dafb',
    blurb: 'Scratch to 3 years: fundamentals, hooks, Fiber, performance, production.',
    pages: [
      { f: 'react/01-fundamentals.html', t: 'Phase 1 · Fundamentals' },
      { f: 'react/02-hooks.html', t: 'Phase 2 · Hooks' },
      { f: 'react/03-intermediate.html', t: 'Phase 3 · Intermediate React' },
      { f: 'react/04-advanced.html', t: 'Phase 4 · Advanced React' },
      { f: 'react/05-production.html', t: 'Phase 5 · Production React' },
      { f: 'react/06-interview.html', t: 'Phase 6 · Interview Prep' }
    ] },
  { id: 'nextjs', title: 'Next.js', mono: 'Nx', color: '#a78bfa',
    blurb: 'App Router, Server Components, caching, Server Actions, production.',
    pages: [
      { f: 'nextjs/01-fundamentals-routing.html', t: 'Fundamentals & Routing' },
      { f: 'nextjs/02-rendering-data.html', t: 'Rendering, Data & Caching' },
      { f: 'nextjs/03-production.html', t: 'Production Next.js' },
      { f: 'nextjs/04-interview.html', t: 'Interview Prep' }
    ] },
  { id: 'nuxt', title: 'Vue & Nuxt', mono: 'Nu', color: '#00dc82',
    blurb: 'Vue 3 reactivity, Composition API, Nuxt 3/4 rendering and data fetching.',
    pages: [
      { f: 'nuxt/01-vue-essentials.html', t: 'Vue 3 Essentials' },
      { f: 'nuxt/02-nuxt-core.html', t: 'Nuxt Core' },
      { f: 'nuxt/03-interview.html', t: 'Interview Prep' }
    ] },
  { id: 'node', title: 'Node.js & Backend', mono: 'No', color: '#8cc84b',
    blurb: 'Runtime internals, Express APIs, auth, streams, scaling, security.',
    pages: [
      { f: 'node/01-core.html', t: 'Node Core & Internals' },
      { f: 'node/02-express-apis.html', t: 'Express & REST APIs' },
      { f: 'node/03-advanced.html', t: 'Advanced & Production Node' },
      { f: 'node/04-interview.html', t: 'Interview Prep' }
    ] },
  { id: 'mongodb', title: 'MongoDB', mono: 'Mg', color: '#4db33d',
    blurb: 'Modeling, indexes, aggregation, transactions, replication, sharding.',
    pages: [
      { f: 'mongodb/01-fundamentals-modeling.html', t: 'Fundamentals, CRUD & Modeling' },
      { f: 'mongodb/02-indexes-aggregation.html', t: 'Indexes & Aggregation' },
      { f: 'mongodb/03-advanced-interview.html', t: 'Advanced & Interview Prep' }
    ] },
  { id: 'postgres', title: 'PostgreSQL & SQL', mono: 'Pg', color: '#6aa5e0',
    blurb: 'SQL from zero, joins, indexes, EXPLAIN, MVCC, transactions, scaling.',
    pages: [
      { f: 'postgres/01-sql-fundamentals.html', t: 'SQL Fundamentals' },
      { f: 'postgres/02-indexes-performance.html', t: 'Indexes & Query Performance' },
      { f: 'postgres/03-transactions-advanced.html', t: 'Transactions, MVCC & Advanced' },
      { f: 'postgres/04-interview-practice.html', t: 'SQL Practice & Interview Prep' }
    ] },
  { id: 'redis', title: 'Redis & Caching', mono: 'Rd', color: '#ff6b5e',
    blurb: 'Data structures, caching patterns, rate limiting, locks, pub/sub.',
    pages: [
      { f: 'redis/01-core.html', t: 'Redis Core' },
      { f: 'redis/02-patterns-interview.html', t: 'Patterns & Interview Prep' }
    ] },
  { id: 'system', title: 'System Design', mono: 'SD', color: '#f5a524',
    blurb: 'Scaling, API design, auth & security, queues, real design case studies.',
    pages: [
      { f: 'system/01-foundations.html', t: 'Foundations of Scale' },
      { f: 'system/02-api-design.html', t: 'API Design' },
      { f: 'system/03-auth-security.html', t: 'Auth & Security' },
      { f: 'system/04-messaging-microservices.html', t: 'Queues, Kafka & Microservices' },
      { f: 'system/05-case-studies.html', t: 'Design Case Studies' },
      { f: 'system/06-practice-product-designs.html', t: 'Practice: Product Designs (Swiggy, Drive, Maps...)' },
      { f: 'system/07-practice-infra-designs.html', t: 'Practice: Infrastructure Designs (Cache, Queue, Search...)' },
      { f: 'system/08-low-level-design.html', t: 'Low-Level Design & Machine Coding' },
      { f: 'system/09-scenario-drills.html', t: 'Scenario, Trade-off & Estimation Drills' }
    ] },
  { id: 'devops', title: 'Git, Docker & DevOps', mono: 'Dv', color: '#38bdf8',
    blurb: 'Git, Linux, Docker, CI/CD, cloud basics, testing, observability.',
    pages: [
      { f: 'devops/01-git-linux-docker.html', t: 'Git, Linux & Docker' },
      { f: 'devops/02-cicd-cloud-observability.html', t: 'CI/CD, Cloud, Testing & Observability' }
    ] },
  { id: 'genai', title: 'Generative AI & LLMs', mono: 'AI', color: '#e879f9',
    blurb: 'How LLMs work, prompting, APIs, RAG, evals, guardrails, cost.',
    pages: [
      { f: 'genai/01-llm-fundamentals.html', t: 'LLM Fundamentals' },
      { f: 'genai/02-prompting-apis.html', t: 'Prompting & LLM APIs' },
      { f: 'genai/03-rag.html', t: 'RAG & Vector Search' },
      { f: 'genai/04-production-interview.html', t: 'Production GenAI & Interview Prep' }
    ] },
  { id: 'agents', title: 'AI Agents', mono: 'Ag', color: '#fb7185',
    blurb: 'Agent loop, tools, memory, MCP, multi-agent, evals, production agents.',
    pages: [
      { f: 'agents/01-fundamentals.html', t: 'Agent Fundamentals' },
      { f: 'agents/02-frameworks-mcp.html', t: 'Frameworks, MCP & Multi-Agent' },
      { f: 'agents/03-production-interview.html', t: 'Production Agents & Interview Prep' }
    ] },
  { id: 'logic', title: 'Logic Building from Zero', mono: 'LB', color: '#f472b6',
    blurb: 'Rebuild your problem-solving brain without AI: think on paper, trace by hand, then code. Start here before DSA.',
    pages: [
      { f: 'logic/01-how-to-think.html', t: 'How to Think: the 6-step method & 30-day plan' },
      { f: 'logic/02-conditions-loops.html', t: 'Conditions, Loops & Number Logic' },
      { f: 'logic/03-patterns-arrays.html', t: 'Pattern Printing & Array Logic' },
      { f: 'logic/04-strings-2d-simulation.html', t: 'Strings, 2D Grids & Simulation' }
    ] },
  { id: 'dsa', title: 'DSA in JavaScript', mono: 'DS', color: '#34d399',
    blurb: 'The patterns that solve most coding rounds, with solved problems.',
    pages: [
      { f: 'dsa/01-complexity-arrays-strings.html', t: 'Big-O, Arrays, Hashing & Strings' },
      { f: 'dsa/02-stack-list-tree-graph.html', t: 'Stacks, Lists, Trees & Graphs' },
      { f: 'dsa/03-recursion-dp-top-problems.html', t: 'Recursion, DP & Top Problems' }
    ] },
  { id: 'practice', title: 'DSA Practice Lab (JS + C++)', mono: 'PL', color: '#22d3ee',
    blurb: 'Pattern-wise LeetCode easy/medium problems with a built-in JS and C++ editor, tests, animated dry runs.',
    pages: [
      { f: 'practice/00-start-here.html', t: 'Start Here: Playground & Pattern Map' },
      { f: 'practice/01-arrays-hashing-prefix.html', t: 'Arrays, Hashing & Prefix Sums' },
      { f: 'practice/02-two-pointers.html', t: 'Two Pointers' },
      { f: 'practice/03-sliding-window.html', t: 'Sliding Window' },
      { f: 'practice/04-binary-search.html', t: 'Binary Search' },
      { f: 'practice/05-stack-monotonic.html', t: 'Stack, Queue & Monotonic Stack' },
      { f: 'practice/06-linked-list.html', t: 'Linked List' },
      { f: 'practice/07-trees-bst.html', t: 'Trees & BST' },
      { f: 'practice/08-heap-intervals-greedy.html', t: 'Heap, Intervals & Greedy' },
      { f: 'practice/09-graphs.html', t: 'Graphs: BFS, DFS, Topological Sort, Union-Find' },
      { f: 'practice/10-backtracking.html', t: 'Recursion & Backtracking' },
      { f: 'practice/11-dynamic-programming.html', t: 'Dynamic Programming' },
      { f: 'practice/12-trie-bits-design.html', t: 'Tries, Bits, Math & Design' }
    ] },
  { id: 'interview', title: 'Interview Playbook', mono: 'IV', color: '#fbbf24',
    blurb: 'Behavioral answers, project deep-dives, scenarios, final revision.',
    pages: [
      { f: 'interview/01-behavioral-hr.html', t: 'Behavioral & HR Rounds' },
      { f: 'interview/02-projects-scenarios.html', t: 'Projects & Full-Stack Scenarios' },
      { f: 'interview/03-final-revision.html', t: 'Final Revision & Mock Sets' }
    ] }
];
