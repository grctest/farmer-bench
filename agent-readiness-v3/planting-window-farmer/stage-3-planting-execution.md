# Stage 3 — Planting execution

## Intended behavior

The agent books a planting work order for a field and crop, binds a runnable machine and operator, and the scheduler executes it into a real `cropStand`. `lat.md/scheduler#Work orders` and `#Capacity` define work orders and capacity; `lat.md/tool-domains#Work-order tools` describes `maybeActivateCropWorkOrder` annotating a proposal with `enablingTool:'activate_work_order'`; `lat.md/crops#Crop development` points at `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`. Seedbed/establishment factors come from `lat.md/crop-operations#Interventions` (`plantingSeedbedFactor`, `downForceEstablishmentFactor`).

## What works now

- **Exposed, reachable, functional.** Probe on seed 1: `plant_field` with `{fieldId:'F-001', cropId:'corn', acres:40, machine_id:'planter_8row', operator:'W-owner', planterDepthIn:2, targetPopulationPerAcre:32000, seedUnits:1280000}` returned `OK`, work order `WO-001` with `status:'active'`, bound `machineId:'planter_8row'`, `operatorId:'W-owner'`, `effectData.kind:'plant_crop'`. After one day the field carried a `cropStand` with `stage:'emergence'`; GDD rose 0 → 1 → 1 and `cumulativeQuality` 0.789 → 0.805 → 0.806 over the next days. This is real state mutation and settlement, not a notice.
- **No charged-but-unrun proposals.** Seed is consumed only after `maybeActivateCropWorkOrder` returns `OK` or `QUEUED` (`src/farmbench/tools/registry-work-order-planting.ts:727-773`); a proposed order with no machine/operator returns before seed drawdown, so the post-v2 fix is present and verified by code.
- **Seedbed and establishment factors are live.** `plantingSeedbedFactor` multiplies `planterDepthFactor` (optimal corn depth 2 in), `populationYieldFactor`, and `downForceEstablishmentFactor` (`src/farmbench/engine/crop-interventions.ts:44-78`), and is applied to `annualYieldPotentialPerAcre` at `crop-completion.ts:516-521`. Probe with depth 2 / 32,000 population produced `populationFactor:0.9552` (seed units vs. catalog rate) and non-zero settled yield.
- Fallback schemas expose all timing arguments: `plant_field` in `src/farmbench/tools/input-schema-fallbacks.json` includes `frostOverride`, `frost_override`, `forecastMinC`, `finalPlantingOverride`, `planterDepthIn`, `meterSetting`, `seedPlateId`, `targetPopulationPerAcre`, `downForcePsi`, `seedLotId`, `replant`, `variety`, etc. (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`). The agent can actually send the documented parameters.

## What is broken or missing now

1. **Settlement uses the completion day, not the booking day (PW-04, Medium-High).** `applyCropWorkOrderCompletion` prices from `completedClock.day` (`src/farmbench/engine/crop-completion.ts:433`), and `createCropStand` stores `plantingDay: completedClock.day` (`:574`). Probe: an order placed on run day 91 (exactly corn's final-planting day) was `active` on day 92, `paused_operator` on days 92–93, and settled on day 94 — Jan day 153, three days past the final date. A timing agent that books perfectly can still be graded as late and uninsured purely from scheduler capacity, with no signal that the date drifted.
2. **Cold-seedbed zeroing lands here (PW-03, High).** The settlement uses the completion-day soil temperature again at `crop-completion.ts:463-470`; see stage 2. A booked order can silently settle to `yieldPotentialPerAcre:0`.
3. **Establishment factors are advisory-only at order time.** `registry-work-order-planting.ts:658-680` pushes `plate_mismatch`, `meter_mismatch`, `tender_unverified` into `warnings`; the actual penalty is applied downstream. That is by design (`lat.md/tool-domains`), but there is no post-settlement read that tells the agent which factor cost it yield — the stand exposes `dailyQuality`/`cumulativeQuality` but not the factor breakdown.

## Exact fixes

- Lint the intended planting day into the effect data at order creation: add `intendedPlantingDay: state.clock.day` to `effectData` in `createPlantingWorkOrder` (and the zoned builder), then have `applyCropWorkOrderCompletion` price `plantingFitness` and coverage from `effectData.intendedPlantingDay` instead of `completedClock.day` (`crop-completion.ts:433,574`). Keep `completedClock.day` only for GDD start. If completion drift itself should cost yield, publish the drifted day in the settlement result and surface it as an alert.
- Carry the order-time computed `seedQuality` in `effectData` (stage 2 fix) so a scheduling delay cannot change germination.
- Add a compact `establishment` breakdown to the settled stand (depth/population/down-force factors) so the agent can audit which timing/setup choice cost it, and feed any cold-seedbed zero into `buildObservation` alerts.
