# Stage 7 — Read-only evidence routes

## Documented contract

`lat.md/operator-dashboard.md#Read-only evidence routes` says `createConfigRoutes` serves `/api/health`, `/api/config`, `/api/catalog`; `createRunRoutes` serves the run list, detail, replay frames/state, frame diffs, timeline, report, transcript and a read-only verification action, opening stores read-only via `inspectRun`; `createSeasonRoutes` serves manifests, leaderboard, report, progress and progress SSE; `createLensRoutes` serves the committed lens artifact read-only; baseline evidence is folded into the validity summary; guard probes must not expose seeds or write outside the run directory.

## What works

- `src/_elysia/app/src/routes/runs.ts` mounts the full read set: `/api/runs`, `/:runRef`, `/replay`, `/replay/state`, `/timeline`, `/report`, `/release`, `/integrity`, `/transcript`, `POST /verify`, and `/api/compare`. `openRun` decodes the ref, resolves+contains the directory, checks existence (404), verifies `realpath` containment, and opens through `inspectRun(..., { readonly: true })` (`src/farmbench/persistence/run-manager.ts#inspectRun`).
- `POST /api/runs/:runRef/verify` reuses `verifyRunManifest` and `verifyRunArchiveManifest`; the report also calls `verifyRunManifest`/`verifyRunArchiveManifest` inside `validitySummaryFor`.
- `src/_elysia/app/src/routes/seasons.ts` reads sealed manifests with `{ allowUnsealed: true, verifyArchives: false }` as documented, filters out `provider === 'human'` from AI leaderboards, and streams progress with `Last-Event-ID`.
- `src/_elysia/app/src/routes/lenses.ts` serves `/api/reference/lenses` read-only via `readLensEvidence`; no replay endpoint exists.
- `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` is folded into `buildValiditySummary` (via run report/release) and labels claims `not-recomputed`, seeds as one-way SHA-256 digests.
- Probe through real `createServerApp`: `/api/runs?limit=5` → `200 api_ok total=0`, missing run → `404 NOT_FOUND`, bad ref → `400 BAD_REQUEST`, `/api/reference/lenses` → `200 api_ok`.
- Tests `baseline-evidence.test.ts`, `lens-evidence.test.ts`, `redact.test.ts` pass.

## Broken or missing

- **Medium — `POST /api/runs/:runRef/mismatch-report` writes into a read-only run directory and can invalidate archive verification.** `src/_elysia/app/src/routes/runs.ts` creates `mismatch-reports/<receiptId>.json` inside the run directory after opening the archive. `src/farmbench/persistence/archive.ts#verifyRunArchive` rebuilds the tree from all files, so a sealed run that passes `verify` will fail `verifyRunArchiveManifest` after a mismatch report is written. The route is also undocumented in `lat.md/operator-dashboard.md`.
- **Low — baseline evidence does not verify anything.** `buildBaselineEvidence` always returns `state: 'not-recomputed'` and `BASELINE_ARTIFACT_PATH` is a code reference string, not a checked artifact; there is no digest check on any baseline. This is at least honest (no fabricated pass), but the stage asks for “verified evidence (including digest checks)”, and no digest verification exists.
- **Low — lens evidence emits raw seeds.** `src/_elysia/app/src/lens-evidence.ts#buildLensEvidence` returns `seed`/`seeds` verbatim from `docs/reference/scripted-year-baseline.json`, whereas baseline digests its seeds. These are committed fixture seeds, but the surfaces are inconsistent.

## Fix

- Move mismatch reports outside the run directory (e.g. `dataDir/mismatch-reports/`) or exclude `mismatch-reports/` from `buildRunArchive`; also document the route.
- Optionally verify a committed baseline artifact by recomputing a content hash and returning `verified`/`mismatch` with the same digest scheme used by `operator-evidence-integrity`.
- Either digest lens seeds or document that fixture seeds are intentionally public and differ from run seeds.
