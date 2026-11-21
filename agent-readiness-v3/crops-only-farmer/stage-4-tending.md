# Stage 4 — Tending

## Intended behavior

Between planting and harvest the crops agent scouts, runs soil tests, sprays and fertilizes within label/REI and weather windows, manages water, and sets tillage/rotation strategy. `lat.md/precision-agronomy#Scouting and soil testing` describes paid, noisy scouting and soil tests; `lat.md/compliance-trade#Application label checks` says product labels are enforced as data (`checkApplicationLabel`, REI, drift, resistance); `lat.md/weather#Work windows` says smoke/lightning/trafficability combine into spray/harvest statuses; `lat.md/land-water#Water operations` describes `manage_water_ops` arming frost protection and pivot/drainage decisions; `lat.md/crops#Tillage strategy and field plans` says `set_tillage_system` is additive to per-pass physics. `lat.md/runner-scripts#Whole-farm planning and budgeting` describes `record_farm_plan` as an optional caller-supplied plan.

## What works now

- `scout_field` and `soil_test` are registered and functional (`src/farmbench/tools/registry/field-work.ts:668` for soil_test; `scouting.ts#scoutingTruth`, `soil-test.ts#createSoilTestRecord`). `get_soil_report`/`get_field_status` expose results.
- Label, REI, drift, and weather gating are present in `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` and `work-windows.ts#assessWorkWindow`; spray work orders use `applySprayLabelChecks` and the hygiene changeover gate (`lat.md/tool-domains#Work-order tools`, `lat.md/compliance-trade#Sprayer hygiene and changeover`).
- `manage_water_ops`, `set_tillage_system`, cover-crop tools (`plant_intercrop`, `terminate_intercrop`), and `manage_work_windows` are registered; tillage policy/residue effects settle (`tillage-policy.ts#tillagePolicyFor`, `crop-operations.ts#applyFieldOperationCompletion`).
- **F-07 is FIXED and probe-verified:** `dry_run` is gated at the dispatcher. `src/farmbench/runner/dispatcher.ts:967` rejects `dry_run:true` unless `toolAcceptsDryRun(name)`; supported domains now include `field_work` and `scheduler` (`registry.ts:191-202`) and are wrapped by `withDryRunEntries` (`:363-367`). Seeds: `order_input` with `dry_run:true` → `VALIDATION_ERROR {path:'/dry_run', message:'dry_run is not supported for this tool'}`; `plant_field` with `dry_run:true` returned a domain `FROST_RISK` with `dryRun:true` data and **no state mutation**. The v1/v2 "preview mutates real state and bypasses night gating" trap is gone.
- **F-12 is FIXED:** status tools expose real args via `fallbackArgKeysFor` merging `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24,148-152`).

## What is broken or missing now

- **N-06 (High, NEW, probe-confirmed): `record_farm_plan` with `amend:true` crashes the run on the next tick.** The tool is registered and advertises re-baselining (`src/farmbench/tools/registry/farm-plan.ts:22,27,39-46`). `recordFarmPlan` appends a new plan (`src/farmbench/engine/farm-plan.ts:152`) with the *same* `yearIndex` (`:131`) plus `revision`/`supersedes` (`:141-143`). But `assertFarmPlanState` enforces one plan per year via `years.has(plan.yearIndex)` (`src/farmbench/engine/state/invariants-extra.ts:1321,1325`) and throws at `:1340`.
  - Probe: file plan `FARMPLAN-0-1` → `OK`; amend → `OK` returning `FARMPLAN-0-2` with `revision:1, supersedes:'FARMPLAN-0-1'`; next `end_phase` → `TypeError: farm plan FARMPLAN-0-2 is invalid` (stack: `invariants-extra.ts:1340` → `assertStateInvariants` → `runScheduler` → `runTick`). A single plan with no amend advances fine, confirming the amend is the trigger.
  - This is a regression of v2 finding N-04: re-baselining was added, but the invariant was not updated to accept superseded revisions. A crops agent that records or amends a whole-farm plan mid-season dies.
- **N-04 (Medium, REGRESSED):** "variance cannot re-baseline" is functionally still blocked because the only re-baselining path is the crashing amend above.
- **F-10 residual:** there is no early per-field harvest-moisture forecast to drive the drying/pre-harvest decisions (stage 1/5).

## Exact fixes

1. **N-06 / N-04:** reconcile the amend feature with the invariant. Preferred: in `assertFarmPlanState` (`invariants-extra.ts:1313-1345`), replace the flat `years.has(plan.yearIndex)` uniqueness with uniqueness on `(yearIndex, revision ?? 0)` plus a check that exactly one plan per year is the current (un-superseded) revision; then make `farmPlanVariance` (`farm-plan.ts#farmPlanVariance:172`) select the latest current revision for the year. Alternative: have `recordFarmPlan` (`farm-plan.ts:146-156`) replace the prior same-year plan rather than append. Add a regression test: file → amend → `end_phase` → no throw, and variance reflects the amended numbers.
2. Keep F-07 enforced: maintain the dispatcher `toolAcceptsDryRun` gate and never use `dry_run` to relax phase gating.
3. Keep F-12 regression coverage: assert every provider-visible status tool includes its handler's required keys.
