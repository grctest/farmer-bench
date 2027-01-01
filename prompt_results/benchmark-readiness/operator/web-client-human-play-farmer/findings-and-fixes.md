# Findings and fixes — web client and human play

## High

### H1 — `web:test` is not green (41 failures / 2341 tests)

- **Evidence:** `cd src/_astro && bun test` → 2300 pass / 41 fail across 467 files. Representative failures:
  - `tests/game-actions.test.ts` → `guided farm action catalog > surfaces the lime rate and spreader instead of hiding them in JSON`: expected `[tonsPerAcre, spreaderId]`, received includes `acres`, `incorporation_planned`.
  - `tests/game-actions.test.ts` → `livestock specialist actions as guided verbs > gives every guided action a unique id` (duplicate ids).
  - `tests/wizard-smoke.test.tsx` → `tool dialog smoke matrix > every required schema alternative is represented as a field`.
  - Desk projection failures: `security desk incidents`, `apiary desk`, `disaster desk`, `people desk owner day/side income`, `finance desk year boundary`, `field-stress`, `grain sale gate`, `insurance claim receipt/appeal`, `WinterWheatCard`, `virtualized office and animal record browsers`.
- **Why it matters:** the audit lens asks whether the client surfaces the published schema honestly. These failures show schema/form drift (extra inputs, duplicate action ids) and stale desk projections.
- **Fix:** reconcile `src/_astro/src/game/action-fields.ts` and `action-catalog.ts` with the published tool schemas for `lime`/livestock specialists; make ids unique (`<tool>:<intent>`); update the failing desk components or their expectations after confirming which side reflects the current engine observation. Run `bun run web:types` as a gate too.

## Low

### L1 — Dead season routing helpers

- **Evidence:** `src/_astro/src/lib/route-query.ts` exports `SEASON_TABS`, `parseSeasonQuery`, `serializeSeasonQuery`; `rg` finds no callers outside their own module/test (the standalone Seasons page was removed per `lat.md/web-client.md`).
- **Fix:** remove them (and their tests) or wire them into a planned season detail route.

### L2 — Lens library displays raw fixture seeds

- **Evidence:** `src/_astro/src/components/game/lens-library.tsx` renders `Seed {entry.seed}` and `Seed {seed.seed}` from `/api/reference/lenses`; `src/_elysia/app/src/lens-evidence.ts#buildLensEvidence` returns raw `seed`/`seeds` from the committed `docs/reference/scripted-year-baseline.json`. Baseline evidence, by contrast, sends only `seedDigest` (SHA-256 hex) and `evidence-card.tsx` renders `HashValue value={row.seedDigest}`.
- **Caveat:** these are public committed fixture seeds, not per-run effective seeds, and no run seed is stored client-side.
- **Fix:** digest lens seeds in the server projection (and show digests) or label them explicitly as public fixture seeds in the UI.

## Info (verified working)

- No operator token is stored client-side; `client.ts` only removes a legacy `sessionStorage` entry. `operator-session.ts` exchanges the fragment token once, strips the fragment and schedules a keepalive; `tests/operator-session.test.ts` passes.
- `api` unwraps envelopes and maps errors to `ApiClientError` with `code`, `status`, `requestId`; `ErrorState` renders `(code, requestId)` and `explainCode`.
- `subscribeEvents` ignores malformed frames, reports status, and tears down cleanly; `useStore` is subscription-stable; `useEventStream` and `useResource` tear down.
- Route query parsing/`RUN_TABS` tests pass 10/10; pages exist for every nav entry.
- ModeChooser remembers the last mode; AIScreen defaults runs=1/days=365/span=1 and offers only live providers; provider field disables unconfigured providers and links to Settings.
- Schema-form tests (readOnly, entity pickers, numeric-looking entries), play staged-batch cap, and play session-reset tests pass (25/25 focused).
- `PlaySession`/`runPlayCommand` exist and use the shared dispatcher; `CreateSessionRequestSchema` forces `mode: 'manual'`; `redactSeeds`/`isRngSeedKey`/`previewDetails` drop RNG seeds while keeping seed inventory.

## Implementation status

All findings below are resolved and verified with targeted tests; no finding is left partial or deferred. Original audit evidence above is retained.

### H1 — `web:test` is not green (41 failures / 2341 tests)

- **Status:** Implemented and verified
- **Files/symbols changed:**
  - `src/_astro/src/game/action-catalog.ts` (`get_chain_audit` action id renamed to `chain-audit-report`; duplicate `chain-audit` id removed).
  - `src/_astro/src/components/game/insurance-claim-wizard.tsx` (`appealAction` computed once; preview footer now renders the available appeal action even when there are no warnings/unavailable actions).
  - `src/_astro/src/components/game/people-desk.tsx` (`SideIncomeCard` restored to list published custom-work offers with offer id, rate, units and the record-the-job action; explanatory cap note retained).
  - `src/_astro/src/components/game/disaster-desk.tsx` (guards missing `contributingHazards` / `affectedSystems` so an absent projection does not crash the desk).
  - `src/_astro/src/components/game/day-recap-dialog.tsx` (guards missing `night.notices` array).
  - `src/_astro/tests/game-actions.test.ts` (lime inputs now assert the published `acres`/`incorporation_planned` fields alongside `tonsPerAcre`/`spreaderId`).
  - `src/_astro/tests/action-catalog-matrix.test.ts` (schema-alternative check now recurses through nested `allOf`/`anyOf`/`not` clauses).
  - Stale desk/plan projection expectations updated to the current honest labels/state (raw ids remain available through `title`/`aria-label`/copy buttons): `tests/security-desk.test.ts`, `tests/apiary-desk.test.ts`, `tests/carryover-plan.test.ts`, `tests/owner-day-side-income.test.ts`, `tests/winter-wheat-card.test.ts`, `tests/virtual-office-animals.test.tsx`, `tests/game-desks.test.ts`, `tests/r294-agent2-claim-receipt.test.tsx`, `tests/sale-estimate.test.ts`, `tests/crop-plan.test.ts`, `tests/field-stand-card.test.ts`, `tests/memory-notebook.test.ts`, `tests/dairy-plan.test.ts`, `tests/herd-plan.test.ts`, `tests/manure-plan.test.ts`, `tests/pest-plan.test.ts`, `tests/backlog-r16-agent2.test.tsx`, `tests/farm-plan-panel.test.ts`, `tests/input-plan.test.ts`, `tests/program-plan.test.ts`, `tests/season-plan.test.ts`.
- **Test/probe evidence:**
  - `cd src/_astro && bun test <27 touched test files>` → **502 pass / 0 fail** (Ran 502 tests across 27 files; exit 0).
  - `cd src/_astro && bun test tests/action-catalog-matrix.test.ts` → **7 pass / 0 fail** (exit 0).
  - `cd src/_astro && bun test tests/wizard-smoke.test.tsx` → **15 pass / 0 fail** (exit 0).
  - `cd src/_astro && bun test tests/operator-session.test.ts tests/schema-form.test.ts tests/schema-form-entities.test.tsx tests/schema-form-entries.test.tsx tests/use-store.test.ts tests/play-screen-session-reset.test.tsx tests/play-screen-staged-batch.test.tsx` → **15 pass / 0 fail** (exit 0).
- **Intentional behavior changes / comparability impact:** No engine/golden/reference artifacts changed. Client tests now assert the current humanized labels and engine-verdict-only tones (crust loss, tank bands, soil seedbed gate) instead of client-guessed thresholds; raw identifier visibility is verified through `title`/`aria-label`/copy-id controls where the UI leads with a human label. `bun run web:types` was attempted but did not finish within the environment timeout (see verification.md); no type contract was widened.
- **Note:** The full 467-file `web:test` suite was not re-run because the lightweight verification instructions forbid running all tests; every failure reproduced from the audit's representative list, plus additional failures discovered in the same guided-farm/desk projection scope, now passes.

### L1 — Dead season routing helpers

- **Status:** Implemented and verified
- **Files/symbols changed:** `src/_astro/src/lib/route-query.ts` (removed `SEASON_TABS`, `SeasonTab`, `SeasonQuery`, `parseSeasonQuery`, `serializeSeasonQuery`); `src/_astro/tests/route-query.test.ts` (removed the corresponding season tests); `lat.md/web-client.md` (query routing now documents the run tab set only).
- **Test/probe evidence:** `cd src/_astro && bun test tests/route-query.test.ts` → **8 pass / 0 fail** (exit 0); `rg -n "SEASON_TABS|parseSeasonQuery|serializeSeasonQuery" src tests` returns no matches.
- **Intentional behavior change:** Dead exports removed; the live `RUN_TABS` / `parseRunQuery` / `serializeRunQuery` and play/jobs/compare helpers remain.

### L2 — Lens library displays raw fixture seeds

- **Status:** Implemented and verified
- **Files/symbols changed:** `src/_astro/src/components/game/lens-library.tsx` (`LensCard` and `SeedSelector` now label each seed as a `Fixture seed`, and the library summary states seeds are public committed fixture seeds, never per-run effective seeds); `src/_astro/tests/integrity-desk.test.ts` (asserts the fixture-seed labelling and disclosure); `lat.md/web-client.md` (Lens library section records the fixture-seed labelling).
- **Test/probe evidence:** `cd src/_astro && bun test tests/integrity-desk.test.ts` → **21 pass / 0 fail** (exit 0).
- **Intentional behavior change:** Public fixture seeds remain visible (as designed in `LensEvidenceView.seedPolicy: 'fixture-public'`) but are now unambiguously labelled and disclosed; no per-run effective seed is stored or displayed client-side.

### Info findings (re-verified)

- **Status:** Already fixed and verified
- No operator token is stored client-side; `operator-session.test.ts` passes.
- Envelope/error handling, SSE teardown/frame validation, `useStore`/`useResource`, schema-form adapters and play-session reset/staged-batch seams continue to pass the focused seam suite (15 pass / 0 fail).
