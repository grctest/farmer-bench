# Stage 6: Planting calendar: right, too early, too late — soybean

**Stage verdict: Fully functional.** May 10-Jun 25 window, day-166 RMA deadline, slopes and void factor all live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/soybean.json:11-31 / RMA_CROP_PROFILES.soybean:171` | source-verified | May 10-Jun 25; optimum May 20-Jun 5; RMA final day 166 |
| Slopes | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:43-50 / #finalPlantingCoverage:969` | source-verified | optimum day 148, 0.003/0.007, 10 C soil gate, 0.7 void factor |
| Replant/insurance | `src/farmbench/engine/timing-curves.ts#replantTriggered:568 / insurance-engine.ts#preventedPlantingCents` | source-verified | replant rebinds resources; prevented planting uses day 166 |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
