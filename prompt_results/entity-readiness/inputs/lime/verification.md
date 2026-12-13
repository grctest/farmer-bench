# Verification: `lime`

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog identity and price authority: `src/farmbench/catalog/data/products/soil_amendment.json:4-56`; `src/farmbench/catalog/products.ts#ProductCatalogSchema`; `src/farmbench/engine/input-market.ts:661, 751-831`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`.
- Lime booking: `src/farmbench/tools/registry-work-order-lime.ts:30-263`; VRA `:284-456`.
- Completion and pH: `src/farmbench/engine/crop-operations.ts:691-801, 1947-1959, 2019-2025`; `src/farmbench/engine/soil.ts:715-744`.
- Staleness and grading: `src/farmbench/engine/soil-grading.ts:396-510, 533-558`; `src/farmbench/engine/crop-completion-harvest.ts:700`.
- Observation/NAV/invariants: `src/farmbench/engine/observe-views.ts:2578-2616, 3029-3032`; `src/farmbench/tools/registry/observability.ts:2558-2647`; `src/farmbench/engine/observe-alerts.ts:1183-1192, 3220-3235`; `src/farmbench/engine/scoring.ts:69-116`; `src/farmbench/engine/state/invariants.ts:924-935`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and second-season replay (no run).
- Whether the opening "standard diversified farm" owns a lime-kitted spreader (the path is reachable through `buy_machine`/`configure_machine`, but the opening fleet was not enumerated in this source-only pass).

## Queries used

File reads by path; content searches for `lime_spreader_kit`, `applyLimeWorkOrder`, `applyLime`, `applied_pending_incorporation`, `limeStaleStatus`, `limeStalenessYieldFactor`, `LIME_HOPPER_CAPACITY_KG`, `LIME_PH_CEILING`, `phosphorusPotassiumRunoffKgHa`, `soilGradingQualityFactor`, `createLimeVraWorkOrders`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-L0, F-I4, F-I5) that were re-checked against today's source |

## Environment notes

- `lat check` was not run: the batch rules forbid the full check chain and `lat.md/` must not be edited.
- No Input/output error was encountered on any path read for this prompt.
