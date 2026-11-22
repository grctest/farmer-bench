# Stage 5 — Replant execution

Once a stand is judged lost, the agent must be able to issue a replant work order, pay a second seed and labour bill, and get a fresh stand with new planting-window effects. The mechanical replant path works — but it is gated on `stage: 'failed'` from a *different* kill cause, so crusting can never actually reach it.

## What works

- There is no separate `replant_*` tool; replanting is a flag on the normal planting tool. `replant` is accepted by `plant_field` (`input-schema-fallbacks.json`, `tools.plant_field` includes `replant`, `targetPopulation`, `populationFactor`) and parsed at `registry-work-order-planting.ts:125-128`.
- When the field holds a failed stand and `replant:true` is passed, the `FIELD_OCCUPIED` guard is bypassed (`registry-work-order-planting.ts:129-136`), and settlement explicitly allows replacement: `replanting = effectData.replant === true && field.cropStand?.stage === 'failed'` (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion:447-455`). [[lat.md/scheduler#Work orders]]
- The second seed cost is real: a new planting work order re-runs seed inventory draw-down or posts a provisional seed expense (`registry-work-order-planting.ts:346-388,777-808`), and machine/operator activation and the scheduler's fuel/wear and crew accounting apply as for any field operation (`registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`). [[lat.md/machinery-labor#Inputs and upkeep]]
- A genuinely fresh stand is created: `createCropStand` at `crop-completion.ts:633-664` receives the new `plantingDay`/`plantingYear` (`:638-639`), the new `populationFactor` (`:640`), new `plantingFitness` (`:643`), and newly computed `yieldPotentialPerAcre` (`:644`), so late-window and current-soil effects are re-priced. This is exactly the "fresh stand with new window effects" the persona needs. [[lat.md/crops#Crop development]]

## What is broken or missing for an AI agent

- **The gateway is stand failure, not population (F-02).** Both the tool guard (`registry-work-order-planting.ts:129-137`) and the settlement guard (`crop-completion.ts:447-451`) require `stage === 'failed'`. Since no crust mechanic ever sets `failed` — the kill causes are frost, drown, hail, drought, and heat (`agronomy.ts:1023-1111`) — a crust-damaged stand never unlocks replant. The scripted driver documents the same rule: "A failed stand (drought/heat/frost/drown/hail) is cleared and replanted … This is the scripted driver's response to the kill gates, not an engine fallback" (`src/farmbench/runner/scripted.ts:431-443`). [[lat.md/runner-scripts#Scripted farm driver]]
- **The trigger is undiscoverable (F-06).** Without an observation alert, the agent only learns replant is possible by probing `plant_field` and reading `REPLANT_REQUIRED` / `FIELD_OCCUPIED`. There is no `get_replant_advice` tool; `replantEconomics` (`timing-curves.ts:616-676`) is embedded only in the `REPLANT_REQUIRED` rejection payload (`registry-work-order-planting.ts:145-161`) and carries no `enablingTool`.
- **Terminate-before-replant friction.** The scripted driver issues `terminate_crop` before replanting a failed stand (`scripted.ts:434-449`); the tool path itself relies on the `replant` flag on the same field. An agent that terminates first and then plants without the flag still gets a clean plant, but pays for an extra operation; there is no single "replant" action that conveys intent end-to-end.
- `replantFeasible` / `REPLANT_TRIGGERS` are not consulted when accepting a replant work order, so a late-season replant that cannot mature is still allowed (only `replantEconomics` reports `feasible:false` in the advisory payload).

## How to fix

- Widen the replant gate to `(stage === 'failed') || replantRecommended` where `replantRecommended` comes from the population trigger added in Stage 4; keep `replant:true` as the explicit agent intent and preserve the failed-stand path.
- Expose `get_replant_advice` (or add an `advice` action to an existing read tool) that calls `replantEconomics` with state-derived prices/GDD and returns `enablingTool: 'plant_field'` plus the exact `replant:true` arguments.
- Surface a `replant_available` alert in `buildObservation` with the field id, trigger reason, and enabling tool; add a seeded test that a crust-thinned stand can be replanted in one `plant_field` call without first terminating.
- Reject or warn on infeasible replant windows using `replantFeasible` in the work-order handler.

## Evidence

Source-verified: `registry-work-order-planting.ts:125-137,145-161,346-388,777-808`; `crop-completion.ts:447-455,633-664`; `scheduler/index.ts#createSchedulerSystem`; `scripted.ts:431-449`; `timing-curves.ts:392-423,581-676`; `input-schema-fallbacks.json tools.plant_field`. Runtime probe unavailable (environment EIO), see folder README.
