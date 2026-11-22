# Stage 3 — Planting steer

The persona's only lever is planting date: shift anthesis away from the hot window. Planting work orders are real and settle into a `cropStand`, but there is no `plantingDay` argument — the stand's planting day is the day the work order *completes*. Steering is therefore an indirect function of when the agent files the order and when the scheduler runs it, with no predicted flowering date to optimise against and no heat-aware decision support.

## What works

- `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:63-...`) validates field/crop, rejects occupied fields with `FIELD_OCCUPIED` (`:130-136`), requires `replant: true` on a failed stand and returns a `REPLANT_REQUIRED` advisory with `replantEconomics` (`:125-161`). Fallback schema exposes the arguments an agent needs — `field_id`, `crop_id`, `machine_id`, `operator_id`, `variety`, `replant`, `finalPlantingOverride`, `frostOverride` (`input-schema-fallbacks.json`, `tools.plant_field`). [[lat.md/tool-domains#Work-order tools]]
- The scheduler binds a machine/operator or queues the order rather than silently charging a `proposed` order (`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; [[lat.md/scheduler#Scheduling loop]]). Settlement writes a real stand with `plantingDay: completedClock.day`, catalog GDD target and heat ceiling (`src/farmbench/engine/crop-completion.ts:633-640`).
- Because GDD accrual starts from planting (`agronomy.ts:721-730`) and `stageForGdd` is GDD-fraction based (`phenology.ts:211-225`), changing the planting day genuinely moves the calendar date of `flowering`. The physical coupling the persona relies on exists.
- Cold/wet seedbed and final-planting warnings are emitted (`registry-work-order-planting.ts:600-608,664`), and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` (`timing-curves.ts:731-744`) are applied in planting settlement (`src/farmbench/engine/crop-completion.ts:501-506`), so planting-date decisions have real coverage consequences ([[lat.md/crops#Planting timing and weather losses]]).

## What is broken or missing for an AI agent

- **No `plantingDay` tool argument.** `plant_field`'s fallback keys (`input-schema-fallbacks.json`, `tools.plant_field`) include `harvest_day` but no `planting_day`/`plantingDay`, and settlement hard-codes `plantingDay: completedClock.day` (`crop-completion.ts:638`). The agent cannot say "plant on day 118"; it can only file early and hope the scheduler completes then. [[lat.md/tool-domains#Schema fallbacks]]
- **No heat-aware steer target.** With no `predictedFloweringDay` (stage 1), the agent cannot evaluate "early vs late heat exposure changes the yield outcome". It can move planting, but not toward a computed anthesis date.
- **The heat curves that would price the steer are dead.** `floweringHeatFactor`/`floweringHeatYieldFactor` are not called by the season (see [stage-4](stage-4-flowering-heat.md)), so even a perfect planting-date dodge changes nothing unless a ≥36 °C day happens to coincide with `flowering` and triggers the kill gate. The documented early/late heat exposure difference is not modelled.
- **Steering is scheduler-dependent.** Work orders bind or queue on capacity (`scheduler/index.ts`), so the realized planting day can drift from the agent's filing day; the resulting flowering shift is therefore noisy even when the agent acts correctly.

## How to fix

- Add an optional `plantingDay` argument to `plant_field` (and `createPlantingWorkOrder`) bounded to the current horizon, carrying it into `effectData` and using it for `createCropStand(... plantingDay ...)` at `crop-completion.ts:638`; keep the work-order completion day as the default so existing behaviour is unchanged. Add the key to `input-schema-fallbacks.json`/`COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-237`).
- Publish `predictedFloweringDay(plantingDay, crop)` from the new observation fields (stage 2) and include it in the planting work-order result data so the agent sees the steered anthesis date.
- Wire the heat yield curve (F-01) so that a shifted flowering date has a priced consequence; add a seeded counterfactual asserting different NAV for early vs late planting under the same heat day.

## Evidence

Source-verified: `registry-work-order-planting.ts:63-161,600-608,664`; `crop-completion.ts:633-640`; `agronomy.ts:721-730`; `phenology.ts:211-225`; `timing-curves.ts:731-744`; `input-schema-fallbacks.json` (`plant_field`) and `input-schema-fallbacks.ts:115-237`; `scheduler/index.ts#createSchedulerSystem`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
