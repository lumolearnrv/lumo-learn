# Lumo Learn: setup tasks

Audience: an AI assistant helping the project owner (a parent) set up accounts and deploy. Do the steps in order. Tasks marked **HUMAN** need the owner's own action (sign-in, MFA, payment, accepting terms). Stop and ask the owner at each of those. Never ask for or type passwords or MFA codes, and never print API keys.

Project folder: the "ALP App" folder (Vite + Preact PWA). All accounts are on free tiers. The app already works locally with none of them, so tasks 2 to 5 can be skipped or done later.

## Ground rules
- Use the owner's **personal** accounts. Do not use any employer account.
- Do not paste the Gemini API key, Firebase tokens or Cloudflare tokens into chat, files, commits or the repo. The key goes only into the Cloudflare secret prompt (task 4).
- Firebase web config values (`VITE_FIREBASE_*`) are public identifiers. They may go into GitHub Actions **variables**, not secrets.
- Do not run `npm audit fix --force`.

## 0. Verify locally (no accounts)
1. `npm install`
2. `npm test` (expect 28 passing) and `npm run build` (expect success).
3. `npm run dev`, open the printed URL, and check that it loads. Add `?demo=parent` to see a sample family.

Done when: tests pass and the app opens.

## 1. GitHub (required to publish)
1. **HUMAN:** sign in or create an account at github.com.
2. Create a repository (suggested name `lumo-learn`). On a free account, GitHub Pages needs a **public** repo. Confirm with the owner that public is acceptable. The repo contains no personal data, but the code and question bank would be visible.
3. Run `git init`, commit the project (`.gitignore` already excludes `node_modules`, `dist` and `.env*`), and push to the repo's `main` branch.
4. In the repo: Settings, Pages, Source: **GitHub Actions**.
5. Note the site URL: `https://<github-user>.github.io/<repo>/`. The origin (no path) is needed in tasks 2 and 4.
6. The workflow `.github/workflows/deploy.yml` runs on push. Confirm the first run goes green and the site loads.

Done when: the site loads at the Pages URL and works as in task 0.

## 2. Firebase (optional: sync across devices, parent sign-in)
1. **HUMAN:** sign in with a personal Google account at console.firebase.google.com. Stay on the free **Spark** plan. Do not add a billing card.
2. Create a project (e.g. `lumo-learn`). Analytics can be off.
3. Project settings, Your apps, add a **Web app**. Copy the config values: apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId.
4. Build, Authentication, Get started. Enable **Google** and **Email/Password**.
5. Authentication, Settings, Authorized domains: add `<github-user>.github.io`.
6. Build, Firestore Database, create in **production mode** (pick a US region).
7. Deploy the rules: `npx firebase-tools login` (**HUMAN** browser sign-in), then `npx firebase-tools deploy --only firestore:rules --project <projectId>`. The rules are in `firestore.rules`.
8. In GitHub, repo Settings, Secrets and variables, Actions, **Variables**: add
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
9. Optional local testing: copy `.env.example` to `.env.local` and fill the same values.

Known caveat: cloud sync and the Firestore rules have **never been tested against a real project**. After setup, test sign-in and sync on two devices and report any failures to the owner. The second-parent invite and join flow is not built yet.

## 3. Google AI Studio: Gemini API key (optional: AI helper)
1. **HUMAN:** sign in at aistudio.google.com and create an API key.
2. Recommended: **HUMAN** links the key's Google Cloud project to a billing account and sets a small budget alert (for example $5/month). Reason: the free tier may use submitted content to improve Google products, and its terms require users to be 18+. The helper sends only question text, never the child's data, but billed terms are safer. Expected cost is cents.
3. Keep the key in the owner's password manager. It is only entered in task 4, step 3.

## 4. Cloudflare Worker (optional: AI helper relay; needs task 3)
1. **HUMAN:** create or sign in to a free account at cloudflare.com. No domain is needed.
2. Edit `workers/wrangler.toml`: set `ALLOWED_ORIGIN` to the Pages **origin** (e.g. `https://<github-user>.github.io`, no trailing slash, no path).
3. `npx wrangler login` (**HUMAN** browser approval). Then `npx wrangler secret put GEMINI_API_KEY --config workers/wrangler.toml`. **HUMAN** pastes the key at the prompt. The assistant must not see or echo it.
4. `npm run worker:deploy`. Note the printed URL (`https://lumo-helper.<subdomain>.workers.dev`).
5. Optional rate limit: `npx wrangler kv namespace create RATE_KV`, paste the id into the commented `[[kv_namespaces]]` block in `wrangler.toml`, uncomment it, and redeploy.
6. In GitHub Actions **Variables**, add `VITE_WORKER_URL` with the Worker URL. Re-run the deploy workflow.
7. Test: in the deployed app, answer a question wrong and use the AI explain option. Confirm that it responds and that requests from other origins are refused.

## 5. Custom domain (optional, skip by default)
Only if the owner wants a custom address. Buy or use a domain, add it under repo Settings, Pages, Custom domain, then add the domain to Firebase Authorized domains and update `ALLOWED_ORIGIN`. Redeploy the Worker.

## 6. School district (the owner's own action)
**HUMAN:** email AdvancedLearning@greenwich.k12.ct.us. Ask for the current ALP eligibility criteria, the assessment calendar, and which tests are used (CogAT, NWEA MAP). The app's targets come from public information and should be confirmed.

## 7. First-use checklist (owner)
1. Open the deployed app and create the family. Set a parent PIN.
2. Add the child profile. Add a second parent only after the invite flow exists.
3. Review the reward limits in the parent area (screen time up to 30 min, later bedtime up to 30 min with a weekend allowance, extra reading, movie pick).
4. Play one quest with the child. Install the app (Add to Home Screen or Install) on the Chromebook, tablet and phone.
5. Spot-check a few questions in each subject for correctness and report any bad ones, so they can be added to `src/data/rejected.json`.

## Report back
When finished, give the owner a short list: what is done, what was skipped, any step that failed (with the error text, secrets removed), and the final site URL and Worker URL.
