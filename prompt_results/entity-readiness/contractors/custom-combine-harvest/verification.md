# Verification - custom combine harvest

## Method

Source-only audit of the FarmBench repository at `/workspace/farmer-bench`, following the prompt's contract and the re-run rules: no test suite, no check chain, no live model provider, no runtime probe, and no writes outside this target folder.

Persona setup recorded for any future authorised probe (none executed here): seed `42`, ruleset `realism_v1`, default standard-difficulty opening state from `createRun` (standard diversified farm), horizon 365 days with week 30 in March. No seed was simulated, so no statement here depends on a particular opening state.

## Evidence classes used

- **source-verified** - read directly from current source in this workspace. All findings and stage verdicts use this class.
- **committed-artifact** - not used as authority; prior reports in this folder were replaced, and CHANGELOG/README claims were checked against source.
- **runtime-probed** - none. Runtime behavior is **not re-probed**.
- **historical** - prior-run claims were re-derived rather than trusted. Two prior claims were not reproducible: (a) that the immediate haul path moves grain, and (b) that capacity hints are physically capped. (a) is corrected in the hauling report; (b) is recorded as `CH-04`.

## Sources read

- `lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `crop-operations.md`, `crops.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `community-welfare.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`, plus the root prompt and AGENTS instructions.
- `src/farmbench/engine/contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `state/invariants-extra.ts`, `state/record-state.ts`, `tile-drainage.ts`, `agronomy-field-weather.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery/hire-contractor.ts`, `registry.ts`, `registry-work-orders.ts`, `registry-work-order-planting.ts`, `field-work.ts`, `input-schema-fallbacks.ts`, `input-schema-fallbacks.json`.
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`.

`lat search` returned no results in this workspace, so navigation used direct reads and `grep`.

## Arithmetic spot checks (source-derived)

- Combine ceiling: `3500 * 2.5 = 8750` c/acre (`commercial-helpers.ts:13,25-28`).
- Pool band: `round(24 * 0.85) = 20` to `round(24 * 1.15) = 28` crew-days, with the draw uniform in [0,1) (`contractor-capacity.ts:141`).
- Reputation factor: score 0 -> 0.8, 50 -> 1.0, 100 -> 1.2 (`contractor-capacity.ts:509`).
- Physical-cap example: pool 24, NPC booked 19, 5 crew-days free; at score 100 the advertised adjusted remaining is 25% -> 6 crew-days, but `bookContractor` caps at 5 (`contractor-capacity.ts:385-395`, `499-514`).

## Environment limitations

None encountered: the workspace mount was readable for every path used. No EIO error occurred.

## What this audit does not establish

- That any dispatcher call succeeds at runtime.
- That the 3,500-8,750c/acre rate is profitable; no seeded 365-day run was executed.
- Any claim about today's behavior from committed artifacts alone.

## Cross-check against the prompt's implementation notes

- "Synthetic maturity gate and real completion resolved" - confirmed for the immediate path (`hire-contractor.ts:833-980`); the booked path also gates on maturity (`coop-system.ts:1140-1157`), but its quality parity is not resolved (`CH-01`).
- "Night +2/-3 and expiry forfeiture resolved" - confirmed (`coop-system.ts:582-640`, `1252-1279`), with `CH-08` caveat.
- "Compact observation contractor slice resolved" - partially: harvest quotes are present, but the booking row's year indexing is not (`CH-12`).
- "CH-01/CH-OBSSEED remain open" - CH-01 (crops absent) is recorded here as `CH-03` Low; the observation-seed issue is `CH-12` Low.
