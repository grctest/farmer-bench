# Stage 10 — Evidence (tests)

## Documented contract

`lat.md/operator-dashboard.md#Verification` says web unit tests cover query-param routing and the session reducer, and `web:build` / `astro check` require the Astro dependencies declared in `src/_astro/package.json`.

## What was run

- `cd src/_astro && bun test` → **2300 pass / 41 fail** across 467 files (2341 tests, ~53 s).
- Focused seam suite: `bun test tests/operator-session.test.ts tests/route-query.test.ts tests/schema-form.test.ts tests/schema-form-entities.test.tsx tests/schema-form-entries.test.tsx tests/use-store.test.ts tests/play-screen-session-reset.test.tsx tests/play-screen-staged-batch.test.tsx` → **25 pass / 0 fail**.
- `web:types` (`astro check`) was not run in this audit (time/CPU); `web:build` was not run.

## Representative failures

- `tests/game-actions.test.ts`: lime action inputs changed (`acres`, `incorporation_planned` now surfaced); duplicate guided action ids for livestock specialist actions.
- `tests/wizard-smoke.test.tsx`: `tool dialog smoke matrix > every required schema alternative is represented as a field`.
- Desk projections: `security-desk`, `apiary-desk`, `disaster-desk`, `people-desk`, `finance-desk`, `field-stress`, `grain-sale-gate`, `insureance claim`, `winter-wheat-card`, `virtual-office-animals`, etc.

## Broken or missing

- The full client test suite is not green, so “the path works” cannot be claimed from `web:test`; the failures are concentrated in guided-farm/desk components rather than the API/session core.
- `web:types` was not verified.

## Fix

- Triage the 41 failures against current observation/schema shapes; the action-catalog duplicate-id and lime-field failures should be fixed first because they directly affect form correctness.
- Run `bun run web:types` in CI and treat it as a gate.
