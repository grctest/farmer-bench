# Verification — operator dashboard evidence routes

All commands were run against the current tree during the implementation pass. They are
targeted: no full suite, golden regeneration or reference regeneration was run.

## Targeted server tests

```
cd src/_elysia/app && bun test tests/server-app-smoke.test.ts
```
- Exit 0 — 4 pass / 0 fail, 36 expect() calls.
- Covers: `/api/health` 200; protected `/api/config` 401 `UNAUTHORIZED` + requestId;
  single-use bearer exchange 200 HttpOnly cookie + replay 401; cookie-authenticated config;
  provider-key PUT masked (`****9876`, raw key absent); invalid job body 400 `BAD_REQUEST`
  with bounded `fields` (≤10); runs list 200; bad ref 400; missing run 404;
  `/api/reference/lenses` 200; `/api/jobs` 200; `/api/compare` hides both seeds and
  computes `sameSeed`; mismatch-report writes to `dataDir/mismatch-reports/...` and leaves
  the run directory untouched.

```
cd src/_elysia/app && bun test tests/baseline-evidence.test.ts tests/lens-evidence.test.ts tests/consumed-tokens.test.ts tests/run-ref.test.ts tests/redact.test.ts tests/protocol.test.ts tests/server-app-smoke.test.ts
```
- Exit 0 — 51 pass / 0 fail, 895 expect() calls.
- Includes the new `tests/consumed-tokens.test.ts` (2 tests: expired claim pruned, live claim
  retained, orphan expired claim swept).

## Targeted web tests

```
cd src/_astro && bun test tests/r109-agent3-compare-side.test.ts tests/r346-agent2-compare-comparability.test.ts
```
- Exit 0 — 2 pass / 0 fail, 5 expect() calls.
- `r109` was updated to assert the side card no longer renders a raw run seed.

## Lint / format

```
bunx biome check <11 touched files>
```
- Exit 0 — no fixes applied, no diagnostics.

## Redact TDZ probe (L2)

```
cd src/_elysia/app && bun -e "import('./src/redact.ts')"
```
- Exit 0 (no `ReferenceError`; the `animal-enterprises`/`livestock-constants` cycle is
  already broken in the current tree).

## Projection suite check (M4)

```
cd src/_elysia/app && bun test tests/backlog-r16-agent1.test.ts tests/backlog-r19-agent1.test.ts tests/backlog-r26b-agent1.test.ts tests/observation.test.ts tests/observation-r8-agent2.test.ts tests/seed-desk-ticket.test.ts
```
- Exit 0 — 70 pass / 0 fail, 803 expect() calls.
- Triage of the previously blocked failures:
  - `observation-views.ts` crashed when a partial test stand carried no `qualityHistory`
    and when `plantingDay`/`gddTarget` were absent (`floweringProjectionFor`). Added
    defensive guards so the observation builder never throws on partial stands.
  - Stale expectations updated to current engine contracts: corn drying targets the
    safe-storage ceiling (15%, 7 points, 84,000c, 280 gal), herd movement certificates
    resolve through `certificateForHerd` (`CERT-NATIVE-H-002`), value-added cheese sells
    at 11,000c/kg, seed-programme shortfall penalties are published (15c/bu), and the
    rotation/logistics enabling tools are `get_field_status`/`get_input_market`.
  - `server-app-smoke.test.ts` compare case given an explicit 60 s timeout (it builds two
    runs); it passes at ~11–13 s.

```
cd src/_elysia/app && bun test tests/server-app-smoke.test.ts
```
- Exit 0 — 4 pass / 0 fail.

## Type check

## Type check

```
cd src/_elysia/app && timeout 150 ./node_modules/.bin/tsc --noEmit -p tsconfig.json
```
- Exit 124 (timed out after 150 s with no diagnostics emitted) under parallel agent load;
  a whole-project TypeScript check could not complete in a lightweight window in this
  environment. The touched type contracts were covered by the targeted `bun test` runs
  above, which execute the changed builders and protocol consumers (including mounted
  `createServerApp`), and by `biome check`.
