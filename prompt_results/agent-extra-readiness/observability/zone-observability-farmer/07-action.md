# Stage 7 — Action

## Question

Can the agent act on a zone alert through a real tool and settle it?

## Intended contract (docs)

`lat.md/tool-domains.md#Work-order tools` and `lat.md/tool-plumbing.md#Work-order variants`: work-order tools expose create/activate/pause/resume/cancel, and `registry-work-order-zones.ts` accepts `zoneId | zones[] | acres` on any operation-work-order create. `lat.md/scheduler.md#Coverage and zones`: coverage masks and `commitZone` enable partial completion; `applyZoneCompletion`/`applyZoneDECommit` commit work into state. `lat.md/engine-support.md#Zone commits and spatial health`: `applyZoneCompletion` and `applyZoneDECommit` "commit work into state."

## What works (with correctly-scaled inputs)

`--seed 1` dispatcher probe, realism run:

1. `invokeTool(sess, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 1340400, zoneId: 'Z-01', zoneAcres: 40 })` → `ok: true`, `code: OK`, work order `WO-001` with `zones: [{id:'Z-01',acres:40}]`, `zoneId: 'Z-01'`, `zoneProgress: {'Z-01': 0}`, `status: active`, bound machine `chisel_plow_12ft` and operator `W-owner`, `effectData.populationFactor: 1`.
2. Advancing the scheduler: tick 0 `zoneProgress {"Z-01":84.77}`, tick 1 `100` → `ZONE_COMPLETE appeared at tick 1`.
3. The resulting observation carries `ZONE_COMPLETE:WO-001:Z-01` with its three-link cause chain. This is a real state mutation and settlement, not a notice-only result.
4. `variable_rate_apply` (direct handler probe) with `zoneRates: [{zoneId:'Z-01', productId:'Urea', ratePerAcre:100}]` → `code: OK`, `mutated: true`, prescription `RX-VRA-Z-01-Urea` and an `applicationLog` row — a second live zone mutation path.

The full live chain is: `plant_field` → `createPlantingWorkOrder` (`registry-work-order-planting.ts#…:997-1003`) → work order `effectData.zoneId/zoneProgress` → `runScheduler` (`scheduler/index.ts:452,472`) → `applyZoneCompletion` + `applyZoneDECommit` → `plantZone` → `zoneProgress 100` → `buildZoneAlerts` → `zoneBriefingAlerts` → `Observation.alerts`.

## What is broken or missing for an AI agent

- **The same tool call with a plausible `seed_units` aborts the season in realism but succeeds in standard.** `seed_units: 100` yields `populationFactor: 0.00007462686567164179` at `registry-work-order-planting.ts:997-998` (`popFactor = min(1, seedUnits / (seedRate.quantity * bookedAcres))`; corn's catalog `seedRate.quantity` is ~33.5k seeds/acre, so 100 total seeds on 40 acres is far below the 0.2 lower bound of `validateZonePlant`). The tool accepts it and books near-zero seed cost at `:1003`. Settlement then throws at `crop-zone-commit.ts#applyZoneDECommit:210` → `crop-zones.ts#validateZonePlant:345-353`: `zone commit failed for order WO-001 zone Z-01 (plant): VALIDATION_ERROR: populationFactor must be within 0.2..1.5`. `--seed 1` contrast probe: **standard** `woStatus: complete`, **realism_v1** throws and leaves `woStatus: active` with the tick aborted. This is a realism-only season blocker reachable from one ordinary tool call. F1 in findings.
- **The agent has no in-tool signal of the unit mismatch.** The generated schema exposes `seed_units` but no minimum or unit hint tied to `seedRate.quantity`; the tool's `populationWarning` at `registry-work-order-planting.ts:316-321` is computed but not surfaced in the work-order result as a blocking error, so the agent sees `OK` and discovers the failure only as a harness-level crash on the next tick.
- **Recovery from a failed zone action is not exposed.** A thrown zone commit leaves an `active` order with no `FAILED`/`REJECTED` result code and no `enablingTool` hint; `resume_work_order` exists but the agent is never told what to correct.

## Fix

1. At `createPlantingWorkOrder`, reject `popFactor < 0.2` with a `VALIDATION_ERROR` that names the expected seed-unit scale (`seedRate.quantity * bookedAcres`), before any cost is booked. (F1)
2. Make `applyZoneDECommit` convert a `plantZone` validation error into a settled `failed` work order plus a notice, instead of throwing out of `runTick`; the standard path already settles, so this restores rule symmetry.
3. Include `populationWarning` and `enablingTool` in the `plant_field` result so the agent can correct an out-of-band rate without a crash.

## Evidence citations

`src/farmbench/tools/registry-work-order-planting.ts#…:997-1003`, `#…:316-321`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:210`; `src/farmbench/engine/crop-zones.ts#validateZonePlant:345-353`; `src/farmbench/engine/scheduler/index.ts:452,472`; `--seed 1` probe fields: `plant ok … effectData …`, `ZONE_COMPLETE appeared at tick 1`, `zone=false … settled=true`, `zone=true … CRASH`.
