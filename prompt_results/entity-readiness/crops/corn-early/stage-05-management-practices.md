# Stage 5: Management practices: best and worst — corn early hybrid

**Stage verdict: Fully functional.** 33,500 seeds/ac, 0.955 stand, 53 L/ha reference, calibration and no-till refusal all live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Population | `src/farmbench/catalog/data/crops/corn_early.json:33-43 / seed-populations.ts#seedPopulationForCrop:224` | source-verified | 33,500 seeds/ac, 0.955 final stand, 53 L/ha |
| Gates | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701 / crop-operations.ts#applySprayWorkOrder` | source-verified | planter/sprayer calibration, PHI/REI, drift and no-till `till` refusal |
| Residue | `src/farmbench/engine/timing-curves.ts:1074 / crop-completion.ts:894` | source-verified | `corn_early` in `MULCH_BONUS_CROPS` |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- Blocked work remains recoverable and is keyed by order id.

## Findings at this stage

No separate defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
