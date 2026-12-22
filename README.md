# Lumo Learn

Adaptive daily practice (math, reading, science, reasoning) for a 4th grader, with XP, coins, an evolving Buddy and parent-approved real rewards. Preact + Vite PWA, local-first; Firebase sync and a Cloudflare/Gemini helper are optional.

```
npm install
npm run dev          # http://localhost:5173  (add ?demo=parent or ?demo=child for sample data)
npm test             # 28 tests
npm run build        # rebuilds the question bank, then the PWA
npm run bank:validate
```

See `docs/brief.md` (decisions, architecture, assumptions) and `docs/executive-presentation.html` (overview and the accounts to set up). Rules for contributors: `CLAUDE.md`.
