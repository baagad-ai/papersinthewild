# AGENTS.md: Papers in the Wild

Project rules for coding agents working in this repo. The brain's core rules apply too: `D:\AI\system\agents-src\core.md` (generated copies live in each agent's global file). This file adds what is specific to this project.

## What this is

A weekly publication where each AI research paper gets a small real experiment, a designed write-up and the raw receipts. For builders and product people. Live on GitHub Pages with 6 episodes (Season 1); episode W40 is written but not pushed. Public repo: `baagad-ai/papersinthewild`. Site: https://baagad-ai.github.io/papersinthewild/

Hub: `D:\AI\hubs\papers-in-the-wild\index.md` (status, next action), `log.md`, `ship.md` (ship plan) and `case-study.md`. Read the hub before non-trivial work.

Current state of this working copy: branch `codex/2026-w40-debate-stop-sign` with uncommitted W40 work. That work belongs to the ship track: do not commit, discard or reformat it unless the task says so.

## Stack

- Language and runtime: TypeScript 5.6 on Node, React 19.
- Framework or UI: Next.js 15.1.6 (app router) with MDX (`@next/mdx`, rehype-pretty-code, shiki), Tailwind 3.4, framer-motion, Observable Plot for charts.
- Build target: static export (`output: "export"`, `basePath: "/papersinthewild"`) deployed to GitHub Pages by `.github/workflows/deploy.yml`.
- Storage: none. Episode content lives in `episodes/` (receipts: runs, logs, build output) and `site/content/`.
- Layout: the Next.js app is in `site/`; the repo root holds `episodes/`, `scripts/` (README index generator) and docs.

## Commands

Run from the repo root unless noted. The app commands run in `site/`.

- Install: `npm ci` (in `site/`)
- Dev: `npm run dev` (in `site/`)
- Build: `npm run build` (in `site/`, writes static output to `site/out/`)
- Preview built site: `npm run preview` (in `site/`)
- README index: `node scripts/build-readme-index.mjs`
- Typecheck: `npx tsc --noEmit` (in `site/`)
- Lint: `npm run lint` exists, but there is no ESLint config yet and `next lint` would prompt interactively. The gate skips lint until a config is added.
- Test: no unit tests yet.
- Gate, fast (while working): `powershell -File scripts/gate.ps1 -Fast` (or `sh scripts/gate.sh -Fast`)
- Gate, full (before calling work done): `powershell -File scripts/gate.ps1`

Fast gate: install, typecheck, lint if configured. Full gate adds the static build and a lychee link check of `site/out`. The ship plan also wants axe, Lighthouse and Playwright 390 px checks; add them to the gate when they exist. `lefthook.yml` runs gitleaks and `gate -Fast` before each commit (lefthook is not installed in this working copy yet).

## Project rules

- Work on a branch. Never commit directly to `main`.
- Smallest correct change. Reuse existing code and the standard library before adding a dependency.
- Never trade away validation, security, accessibility or data-loss protection for brevity.
- Mark any deliberate shortcut with a `ponytail:` comment that names the ceiling and the upgrade trigger.
- Commits follow Conventional Commits: `<type>(<scope>): <imperative outcome>`.
- No secrets in the repo. `.env*`, keys and tokens stay out; gitleaks runs on every commit.
- Receipts over claims: every number in a write-up must open a file in `episodes/`. If it cannot, it does not ship.
- Episode folders (`build/`, `build-deeper/`, `runs/`, `*.log` inside `episodes/`) are content and must be committed. Do not add ignore rules that hit them.
- `publish.sh` is maintainer-only and gitignored. Do not commit it.
- Keep the 390 px layout working; check charts for aria labels and keyboard access.
- Licence plan (unconfirmed): code MIT, content CC BY-SA 4.0. Do not add or change licence files without the user's confirmation.

## Release process (approval required)

Nothing in this section runs without the user's explicit approval in chat and an approval note in `D:\AI\system\approvals\pending\`.

1. Run the full gate on the release branch. It must pass.
2. Update the version and the changelog. Draft release notes to `D:\AI\hubs\papers-in-the-wild\ship.md`.
3. Build the site locally and record checksums in the hub.
4. Write an approval note with `kind: git-push-main` or `publish-site` and the exact command. Pushing to `main` triggers the GitHub Pages deploy, so it counts as publishing. Stop.
5. After the user runs `brain approve <id>`, run only that command. Record the result in `log.md`.

Never publish, push, change repo visibility or change the custom domain without an approval.

## Hub link

Hub: `D:\AI\hubs\papers-in-the-wild`
