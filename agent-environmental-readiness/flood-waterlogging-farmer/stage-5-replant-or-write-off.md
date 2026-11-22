# Stage 5 — Replant or write-off

When a stand drowns, the loop must let the agent see a failed stand and replant it (or deliberately write it off) with real settlement. The replant machinery is genuinely wired and settles a fresh stand at a second seed cost — but the only live kill trigger is a rare `flood` event, not the prolonged rain this persona tracks. A waterlogged-but-live stand returns `FIELD_OCCUPIED`, the replant economics is advisory-only inside a rejection, and there is no emerged-population state for a "thin stand" decision.

## What works

- Flood can actually kill a crop: `floodActive` plus an `emergence`/`vegetative` stand sets `failedStand = true`, `killCause = 'drown'` (`src/farmbench/engine/agronomy.ts:1057-1063`), and the stand is persisted with `stage: 'failed'` while keeping its history for audit (comment at `:1020-1024`). Other kill causes are frost/hail/drought/heat (`:1046-1079`). [[lat.md/crops#Crop development]]
- Replant is reachable through the public tool: `createPlantingWorkOrder` parses `replant === true | 'true' | 1` (`src/farmbench/tools/registry-work-order-planting.ts:125-128`), refuses a live stand with `FIELD_OCCUPIED` (`:129-136`), and returns a `REPLANT_REQUIRED` advisory with `replantEconomics(...)` when a failed stand has no replant flag (`:137-161`). `replant` and `targetPopulation` are in the `plant_field` fallback schema (`src/farmbench/tools/input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]
- Settlement is real: `applyCropWorkOrderCompletion` allows replacement only when `effectData.replant === true && field.cropStand?.stage === 'failed'` (`src/farmbench/engine/crop-completion.ts:447-455`), then creates a new stand with a fresh yield potential and quality history (`:456-480` onward). A second seed is charged by the normal planting path.
- Write-off exists as a generic `terminate_crop` work order (`WORK_ORDER_OPERATIONS` includes `terminate_cover`, and crop termination is handled in `src/farmbench/tools/registry-work-orders.ts:132,1423`). [[lat.md/scheduler#Work orders]]

## What is broken or missing for an AI agent

- **The persona's rain cannot drown a stand (F-03).** The non-event branch of the drown gate is `soil.saturation >= 0.99` (`src/farmbench/engine/agronomy.ts:1058`), but `soil.saturation` is a static 0.415–0.51 constant (`src/farmbench/engine/soil.ts:88-132`) never updated by `updateSoilWithFlux`. Only an active `flood` event (5% annual probability, `events.json:50-57`) can kill, so the drown→replant decision is almost never reachable from sustained ponding.
- **No population/thin-stand signal (F-10).** There is no `emergedPlantsPerAcre` or `targetPlantsPerAcre` on `CropStandState` (`src/farmbench/engine/state/field-state.ts`) and `FieldObservation` has no emergence or population fields (`src/farmbench/engine/observe.ts:173-190`). `populationFactor` is a seeding-rate ratio fixed at planting (`src/farmbench/engine/crop-completion.ts:463-466`) and never mutated, so a rain-thinned stand is neither visible nor priced until it reaches `stage:'failed'`.
- **Live-but-damaged stands are a dead end.** Any crop stand that is not `failed` returns `FIELD_OCCUPIED` (`src/farmbench/tools/registry-work-order-planting.ts:129-136`) even if waterlogging has cut its quality to near zero via the constant waterlogging factor (Stage 2/3). The agent cannot replant early on agronomic grounds.
- **Economics is advisory-only.** `replantEconomics` is computed only inside the `REPLANT_REQUIRED` rejection (`src/farmbench/tools/registry-work-order-planting.ts:145-161`) with hardcoded `survivingStandFraction: 0.1` and `replantYieldFraction: 0.75`; there is no read tool, no `enablingTool` on the advisory, and `replantFeasible` is not used to gate the work order. [[lat.md/crops#Planting timing and weather losses]]
- **No flood-specific write-off settlement.** `terminate_crop` is a generic work order; there is no written-off-stand reconciliation, no `drownLossPct` on the stand, and no link from the drown kill to crop-loss insurance in the replant path. The only audit trail for a drowned stand is the kill cause in state and a failure notice.

## How to fix

- Make the drown gate use dynamic water (Stage 2 fix) so a multi-day ponding event can set `stage:'failed'`; keep `floodActive` as an accelerant, not the sole trigger.
- Add `emergedPlantsPerAcre` / `targetPlantsPerAcre` to `CropStandState` and `FieldObservation`, and let `stage === 'failed' || replantRecommended` satisfy both the tool gate (`registry-work-order-planting.ts:129-137`) and settlement gate (`crop-completion.ts:447-448`) while keeping `replant: true` as explicit intent.
- Turn `replantEconomics` into a `get_replant_advice` read tool returning state-derived GDD, price, seed cost and the exact `plant_field {replant:true}` call; put `enablingTool: 'plant_field'` on the `REPLANT_REQUIRED` advisory.
- Persist a `drownLossPct`/`killCause` reconciliation on the stand and echo it in harvest/observation data, and connect the drown kill to `report_crop_loss` so a write-off has an auditable insurance path.

## Evidence

Source-verified: `agronomy.ts:1020-1024,1046-1079,1057-1063`; `registry-work-order-planting.ts:125-161`; `crop-completion.ts:447-480`; `soil.ts:88-132`; `events.json:50-57`; `observe.ts:173-190`; `input-schema-fallbacks.json` (`plant_field.replant`); `work-orders.ts:15-38`. Runtime probe unavailable (environment EIO), see folder README.
