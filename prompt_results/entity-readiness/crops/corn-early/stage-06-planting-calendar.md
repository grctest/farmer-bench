# Stage 6: Planting calendar: right, too early, too late — corn early hybrid

**Stage verdict: Partially functional.** The window is distinct, but the early hybrid is scored with full-season corn's slope table.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/corn_early.json:11-31 / calibrated-finance.ts#RMA_CROP_PROFILES:148-160` | source-verified | Apr 10-May 25; optimum Apr 15-May 5; final day 155 with provisional RMA alias |
| Slope alias | `src/farmbench/engine/timing-curves.ts#TIMING_CROP_ALIASES:183-185 / PLANTING_SLOPES.corn:37-42` | source-verified | no `corn_early` row; uses optimum day 121, 0.004/0.009 per day |
| Void factor | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage:969/#FINAL_PLANTING_VOID_FACTOR:982` | source-verified | final day 155 drives coverage and 0.7 void factor |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- RMA prevented planting resolves against the same day-155 profile (`insurance-engine.ts#preventedPlantingCents`).

## Findings at this stage

CE-02: earlier catalog optimum is not reflected in the applied slope; CE-03: code has a provisional RMA profile, contradicting 'explicitly non-RMA' text.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
