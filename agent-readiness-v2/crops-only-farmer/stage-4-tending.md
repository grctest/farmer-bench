# Stage 4 — Tending

Tending covers scouting, pest/disease pressure, spray label checks and REI, weather windows, water operations, tillage, and rotation/cover crops. The underlying models are rich and reachable. With F-05 fixed, spray/fertilize/lime can now actually activate; irrigation remains unplayable because of F-01. The notable agent-facing defect is the `dry_run` trap.

## Intended behaviour (design)

- Scouting reveals noisy field truth at a cost (`lat.md/precision-agronomy#Scouting`), soil tests record composite samples with turnaround and nitrate credit (`lat.md/precision-agronomy#Soil testing`).
- Pest/disease pressure, economic thresholds, resistance, REI re-entry, spray coverage/drift, and label checks are implemented (`lat.md/crop-operations#Interventions`, `lat.md/tool-domains#Work-order tools`, `lat.md/precision-agronomy#Pest pressure`).
- Weather windows gate spray/harvest via smoke, lightning, frost, and trafficability (`lat.md/weather#Work windows`); `manage_water_ops` handles frost arming, pivot service, and drainage (`lat.md/land-water#Water operations`).
- Whole-field tillage policy and cover/rotation are additive and never decide field work for the agent (`lat.md/crops#Tillage strategy and field plans`, `lat.md/crops#Intercropping and polyculture`).
- Dry-run previews are supposed to run on cloned state (`lat.md/simulation#Phase clock`, `lat.md/tool-domains#Dry run`).

## What works now (verified, seed 1 / source)

- `scout_field` is a real read+money tool: charges a fee and stores a `scoutingHistory` record (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/engine/scouting.ts#scoutingTruth`, `#createScoutingRecord`). It refuses `NO_CROP` on an unplanted field.
- `soil_test` charges a composite fee and creates a dated test with turnaround and sampling uncertainty (`src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/soil-test.ts#createSoilTestRecord`).
- `set_tillage_system` records the field-level policy (`src/farmbench/engine/tillage-policy.ts#tillagePolicyFor`); a `till` order on a no-till field is refused and pass fuel/wear scale by policy (`lat.md/crops#Tillage strategy and field plans`).
- Pest/disease pressure, REI re-entry, spray coverage/drift, and label checks are implemented (`src/farmbench/engine/pests.ts#advancePestPressure`, `#economicThresholdPressure`; `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome`; `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`).
- **F-05 FIXED — spray/fert/lime now bind resources.** `src/farmbench/tools/registry-work-orders.ts:734-736` (fertilize), `:1119-1121` (spray), `src/farmbench/tools/registry-work-order-lime.ts:174-175` (lime). An agent supplying `machine_id` + `operator` gets an `active` or `QUEUED` order rather than a silently proposed one.
- **F-12 FIXED — status tools are addressable.** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:145-152` merges `COMMON_TOOL_ARG_KEYS` into every fallback schema, so `fieldId`/`field_id` and `focus` are present on scouting/status tools. Probe schemas confirm broad keys on `scout_field`, `get_wildlife_status`, etc.
- `manage_water_ops` handles frost arming, pivot service, and drainage (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`); weather windows gate work (`src/farmbench/engine/work-windows.ts#assessWorkWindow`).

## What is broken or missing now

- **F-07 (High, still-open): `dry_run` mutates and bypasses night gating.** `DRY_RUN_DOMAINS = {machinery, labor, markets, finance}` (`src/farmbench/tools/registry.ts:187-192`), so `withDryRun` never wraps `field_work`/`scheduler`/`inputs`/`storage`. But `dry_run` is accepted as a broad validation key on all tools, and the dispatcher skips `PHASE_NOT_ALLOWED` when `args.dry_run === true` (`src/farmbench/runner/dispatcher.ts:824-828`) then calls `tool.invoke(session.run.state, ...)` on the **real** state (`:1020`). The code comment claims previews run on cloned state, but no clone occurs for non-dry-run domains. A crops agent that previews a night spray will silently mutate state.
- **F-01 (Critical, still-open): irrigation is unplayable.** See stage 3; any `irrigate_field` order crashes the next tick. `manage_water_ops` (frost arming/pivot service/drainage) does not apply water to the soil, so it is not a substitute.
- **N-04 (Medium, still-open): plan variance cannot re-baseline.** `src/farmbench/engine/farm-plan.ts:103-105` returns `PRECONDITION_FAILED` if a plan for the current year already exists, so a mid-season pivot cannot re-file the whole-farm plan and recompute variance (`lat.md/agent-readiness#Adaptive strategy-switching farmer`).
- **F-15 (Medium, still-open; informational):** `realism_v1` catalogs wire `supplyShocks` physics (`src/farmbench/engine/systems.ts:82-86`) beyond the documented spatial/cohort scope; do not compare rulesets on one leaderboard (`lat.md/architecture#Rulesets and comparability`).
- REI/weather gating uses notices/warnings rather than hard errors in several places; a naive agent may receive `OK` while efficacy is degraded. Calibration/clarity issue, not a broken mutation.

## Exact fixes

1. **F-07** — At `src/farmbench/runner/dispatcher.ts#invokeToolCore`, reject `dry_run:true` unless `toolAcceptsDryRun(name)` is true; never use `dry_run` to relax `PHASE_NOT_ALLOWED`. For previews of non-dry-run domains, invoke against a cloned state (as `src/farmbench/tools/dry-run.ts#invokeDryRun` already does) and discard the result. Add a test that a night `plant_field` with `dry_run:true` neither mutates state nor succeeds.
2. **F-01** — Apply the `normalizeWater` fix from stage 3.
3. **N-04** — Allow re-filing/updating the current year's plan in `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (e.g. key plans by `{yearIndex, revision}` and compute variance against the latest revision), or expose an `amend_farm_plan` tool.
4. **F-12 residual** — Add a schema-vs-handler parity test so a future status tool cannot regress to `action`-only.

## Evidence

Static traces at the cited symbols plus dispatcher probes (`probe-crops-marketing.ts`) showing `plant_field` with `dry_run:true` returned a domain result (`FIELD_CROP_WORK_PENDING`) with no cash change; phase-gate bypass verified in source.
