# Verification - custom baling

## Method

Source-only audit of `/workspace/farmer-bench` under the re-run rules: no tests were run, no check chain, no live provider, no runtime probe, no writes outside this target folder.

Recorded setup for a future authorised probe (not executed): seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Evidence classes

- **source-verified** - all verdicts and findings.
- **committed-artifact** - test files and previous reports were read as dated evidence only; they are not authority.
- **runtime-probed** - none; runtime behavior is **not re-probed**.
- **historical** - the prior `BA-01` claim ("immediate baling creates real feed despite the recorded-only label") was re-derived and is **not reproducible**:
  - the immediate branch mutates only for harvest, spray, tiling and `operation === 'till'` (`hire-contractor.ts:849-1087`), and baling's operation is `bale_straw`;
  - the straw-creating `bale_straw` branch of `applyFieldOperationCompletion` (`crop-operations.ts:2308-2340`) has no caller on the hire path;
  - the booked path returns unchanged state for recorded-only bookings (`coop-system.ts:812-830,881`);
  - the contractor order is complete with no progress hours, so the machinery night pass skips it (`machinery-system.ts:1243-1256`);
  - the observation alert explicitly says the bale hire records cost only and curing/moisture risk stays with the farmer (`observe-alerts.ts:2711-2725`).
  The `BA-01` id is reused here for the immediate-drawdown finding; the old "creates feed" claim is retired.

## Sources read

- `lat.md/`: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `livestock.md`, `livestock-systems.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- `src/farmbench/engine/`: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `crop-operations.ts`, `forage.ts`, `machinery-system.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `state/invariants-extra.ts`, `state/record-state.ts`.
- `src/farmbench/tools/`: `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/runner/dispatcher.ts`.
- `tests/unit/entity-readiness/contractors-custom-baling.test.ts` (read only, never executed).

`lat search` returned no results; direct reads and `grep` were used.

## Arithmetic spot checks

- Ceiling: `1400 * 2.5 = 3500` c/acre.
- Pool band: `round(30 * 0.85) = 26` to `round(30 * 1.15) = 35` crew-days.
- Standing: 0 -> 0.8, 50 -> 1.0, 100 -> 1.2.
- Hint/physical example: 5 free crew-days advertised as 6 at score 100.

## Environment limitations

None. No EIO error occurred.

## What this audit does not establish

- Runtime success.
- Whether hiring bale crew is economically better than owning a baler; no seeded run.
