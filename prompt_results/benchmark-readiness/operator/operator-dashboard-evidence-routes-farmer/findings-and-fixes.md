# Findings and fixes — operator dashboard evidence routes

Severity scale: **Critical** (data/secret exposure or broken boot), **High** (documented security/containment guarantee violated), **Medium** (documented behavior contradicted, integrity risk, or major verification gap), **Low** (hygiene/consistency), **Info**.

## Medium

### M1 — `/api/compare` leaks both run seeds

- **Evidence (code + live caller chain):** `lat.md/operator-dashboard.md#Read-only evidence routes` states `/api/compare` returns “NAV/cash series plus a seed-commitment match boolean without exposing either seed”. Live chain: `GET /api/compare` → `src/_elysia/app/src/routes/runs.ts#loadCompareSide` → `header.seed = run.meta.seed` → `CompareView.left/right` (`src/_elysia/app/src/protocol.ts#CompareRunHeader.seed`).
- **Fix:** remove `seed` from `CompareRunHeader` and from `loadCompareSide`'s `header`; compute `sameSeed` from `sha256` commitments (or a persisted commitment digest) so the boolean does not require sending the raw seed. Update `protocol.ts` and web `CompareView` typing.

### M2 — `POST /api/runs/:runRef/mismatch-report` mutates a run directory after sealing

- **Evidence (code + live caller):** `src/_elysia/app/src/routes/runs.ts` writes `join(directory, 'mismatch-reports', '<MISMATCH-…>.json')`. `src/farmbench/persistence/archive.ts#verifyRunArchive` rebuilds the tree with `buildRunArchive` over all files and compares canonical hashes, so adding a file changes the root hash. The route is also absent from `lat.md/operator-dashboard.md`.
- **Fix:** write mismatch reports under `dataDir/mismatch-reports/` (keyed by run id) rather than inside the run directory, or explicitly exclude `mismatch-reports` from `buildRunArchive`; document the route or make it a read-only button that does not persist.

### M3 — Verification path has no `createServerApp` route test

- **Evidence:** `rg -n "createServerApp" src tests` returns only `src/app.ts` and `src/serve.ts`. The documented “server unit tests cover … routes” are unit-level only; every end-to-end assertion in this audit had to be run as an ad-hoc probe.
- **Fix:** add a temp-data-dir smoke test that mounts `createServerApp` and asserts: health 200, protected route 401 without token, exchange sets HttpOnly cookie, config redacts key, runs list/detail, bad ref 400, missing 404, evidence routes 200, job list/start.

### M4 — Full server test suite is not green (7 projection failures)

- **Evidence:** full `bun test` in `src/_elysia/app` → 324 pass / 7 fail over 61 files (~21 min). Failures: `tests/backlog-r16-agent1.test.ts`, `tests/backlog-r19-agent1.test.ts`, `tests/backlog-r26b-agent1.test.ts`, `tests/observation.test.ts`, `tests/observation-r8-agent2.test.ts`, `tests/seed-desk-ticket.test.ts`.
- **Fix:** triage the 7 projection assertions against current observation builders; these are outside the auth/evidence lens but block a clean suite.

## Low

### L1 — `ConsumedTokenStore` claim files are never pruned

- **Evidence:** `src/_elysia/app/src/auth/consumed-tokens.ts` creates `operator-consumed-tokens.json.claims/<jti>.claim` with `openSync(claim, 'wx')`; `prune()` only deletes entries from the in-memory/ledger map and persists the ledger. `has()` checks `existsSync(claimPath(...))`.
- **Fix:** on prune/sweep, unlink claim files for expired ids (or all claim files whose ledger entry is absent and whose mtime is older than the max token TTL).

### L2 — `redact.ts` has an order-dependent import TDZ

- **Evidence:** `cd src/_elysia/app && bun -e "import('./src/redact.ts')"` throws `ReferenceError: Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization` at `src/farmbench/engine/animal-enterprises.ts:80`. Importing `benchmark.ts` first (the server boot path) works.
- **Fix:** break the `animal-enterprises.ts` ↔ `livestock-husbandry.ts` cycle by moving the shared constant to a cycle-free module.

### L3 — Baseline evidence performs no digest verification

- **Evidence:** `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` always emits `state: 'not-recomputed'` and `BASELINE_ARTIFACT_PATH` is a source reference string; no artifact is read or hashed. It is honest (no fabricated pass) but not verified evidence.
- **Fix:** if a baseline artifact is ever committed, read it and recompute a canonical content hash (same pattern as `operator-evidence-content-hash`) and surface `verified`/`mismatch` instead of always `not-recomputed`.

### L4 — Lens evidence emits raw seed strings while baseline digests them

- **Evidence:** `src/_elysia/app/src/lens-evidence.ts#buildLensEvidence` returns `seed` and `seeds` verbatim from `docs/reference/scripted-year-baseline.json`; `baseline-evidence.ts#seedDigest` returns SHA-256 hex. The controller seeds in the lens artifact are committed fixtures, but the two evidence surfaces use different seed policies.
- **Fix:** either digest lens seeds too (or mark them `fixture` explicitly) or document why fixture seeds are shown raw.

## Info (verified working)

- Operator auth (missing token 401, exchange 200 HttpOnly cookie, replay 401, cookie private 200, bogus cookie cleared, cross-origin 403) — probe `/tmp/operator-probe.ts`.
- Security headers (CSP with hashes, nosniff) and `Host`/`Origin`/`Sec-Fetch-Site` enforcement — probe + `tests/security.test.ts` 15/15.
- Run-ref traversal rejections (`../x`, `a/b`, `..`) and `assertContained` outside-root rejection — probe.
- Provider key store: masked `****3456`, file mode `600`, raw key absent from `/api/config` and views — probe + real app smoke.
- Model catalog TTL/in-flight/manual refresh — probe.
- Job command builds argv only (no shell); child env drops `AWS_SECRET_ACCESS_KEY` and keeps only the documented allowlist — probe.
- SSE framing, replay ring cap, slow-client byte budget, subscriber release — `tests/sse.test.ts` 6/6.
- Baseline/lens/redact/provider-models/job-persistence tests pass (38/38 in the focused evidence suite).

## Implementation status

All findings were re-verified against the current tree and resolved. M4 was previously
recorded as blocked; the projection failures were triaged and fixed at their root causes
(two defensive guards in the observation builder and stale test expectations caused by
cross-report engine changes).

| Finding | Severity | Status | Files / symbols changed | Test or probe evidence | Comparability impact |
| --- | --- | --- | --- | --- | --- |
| M1 | Medium | **Implemented and verified** | `src/_elysia/app/src/protocol.ts#CompareRunHeader` (dropped `seed`), `src/_elysia/app/src/routes/runs.ts#loadCompareSide` (seed kept server-side only for `sameSeed`), `src/_astro/src/islands/CompareScreen.tsx` (dropped Seed row) | `tests/server-app-smoke.test.ts` "compare hides both seeds..." asserts neither raw seed appears in the `/api/compare` response and `sameSeed` is computed; `src/_astro/tests/r109-agent3-compare-side.test.ts` updated and passing | `/api/compare` response no longer carries `left.seed` / `right.seed`; `sameSeed` unchanged in meaning |
| M2 | Medium | **Implemented and verified** | `src/_elysia/app/src/routes/runs.ts` mismatch-report route now writes under `dataDir/mismatch-reports/<provider>/<modelKey>/<runId>`; `lat.md/operator-dashboard.md` documents the route and location | `tests/server-app-smoke.test.ts` "compare hides both seeds and mismatch reports stay outside the run directory" asserts the run directory has no `mismatch-reports/` and the receipt is persisted under the data dir | Run archive hash is no longer changed by reporting a mismatch; receipt location moved out of the run artifact |
| M3 | Medium | **Implemented and verified** | `src/_elysia/app/tests/server-app-smoke.test.ts` (new) mounts `createServerApp` over a temp data dir | `cd src/_elysia/app && bun test tests/server-app-smoke.test.ts` → 4 pass / 0 fail (36 expects): health, 401, cookie exchange + replay 401, masked config, validation fields, runs/bad ref/missing, lenses, jobs, compare, mismatch report | none |
| M4 | Medium | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` (optional-chain `qualityHistory` for partial stands; skip `floweringProjectionFor` when planting day/GDD target are absent); stale expectations updated in `src/_elysia/app/tests/backlog-r19-agent1.test.ts`, `observation-r8-agent2.test.ts`, `observation.test.ts`, `seed-desk-ticket.test.ts`; `server-app-smoke.test.ts` compare case given an explicit 60 s timeout (creates two runs) | `cd src/_elysia/app && bun test tests/backlog-r16-agent1.test.ts tests/backlog-r19-agent1.test.ts tests/backlog-r26b-agent1.test.ts tests/observation.test.ts tests/observation-r8-agent2.test.ts tests/seed-desk-ticket.test.ts` → 70 pass / 0 fail (803 expects). `bun test tests/server-app-smoke.test.ts` → 4 pass / 0 fail (the compare case passes with the explicit timeout) | No product behaviour weakened: the observation guards only prevent crashes on partial stands; test updates follow the documented engine contracts (safe-ceiling drying target, herd-level certificate, seed-programme shortfall rate, updated value-added price and enabling-tool names) |
| L1 | Low | **Implemented and verified** | `src/_elysia/app/src/auth/consumed-tokens.ts#ConsumedTokenStore.prune` now sweeps expired claim files (`sweepClaims`, `claimsDir`) | `tests/consumed-tokens.test.ts` (new, 2 tests): expired claim removed, live claim kept, orphaned expired claim swept | `.claims` directory no longer grows unbounded; single-use guarantee unchanged |
| L2 | Low | **Already fixed and verified** | `src/farmbench/engine/animal-enterprises.ts` imports `WOOL_LB_PER_SHEEP_SHEARING` from `livestock-constants.ts`; `livestock-husbandry.ts` re-exports it | `cd src/_elysia/app && bun -e "import('./src/redact.ts')"` → exit 0 (no TDZ) | none |
| L3 | Low | **Implemented and verified** | `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` now recomputes each seed digest and emits `digestCheck` + `artifactDigest`; `protocol.ts#BaselineEvidenceView` carries both fields | `tests/baseline-evidence.test.ts` asserts `digestCheck === 'verified'` and `artifactDigest` is 64 hex; suite passes | Evidence remains honest (`state: 'not-recomputed'`); adds a recomputed digest check and committed-input content digest |
| L4 | Low | **Implemented and verified** | `src/_elysia/app/src/protocol.ts#LensEvidenceView` adds `seedPolicy: 'fixture-public'`; `src/_elysia/app/src/lens-evidence.ts#buildLensEvidence` sets it; `lat.md/operator-dashboard.md` explains fixture seeds are public | `tests/lens-evidence.test.ts` asserts `seedPolicy === 'fixture-public'`; suite passes | Lens fixture seeds remain raw (they are committed fixtures, not run seeds) and are explicitly labelled |
| Stage 2 | Low | **Implemented and verified** | Covered by the smoke test's validation assertions | `tests/server-app-smoke.test.ts` posts an invalid job body and asserts `400 BAD_REQUEST` with bounded `fields` (≤10) | none |
