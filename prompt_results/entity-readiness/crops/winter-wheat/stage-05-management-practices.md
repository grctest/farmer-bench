# Stage 5: Management practices: best and worst — winter wheat

**Stage verdict: Fully functional.** 1.35M seeds/ac, 0.85 stand, 308 L/ha, Feekes-timed fungicide and no-till refusal are live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Population | `src/farmbench/catalog/data/crops/winter_wheat.json:33-43 / seed-populations.ts#seedPopulationForCrop:224` | source-verified | 1.35M seeds/ac, 0.85 final stand, 308 L/ha |
| Fungicide | `src/farmbench/engine/crop-interventions.ts#diseaseWindowSprayValue / spray-ticket-terms.ts` | source-verified | Feekes 10.5.1 window changes infection/mycotoxin outcome; arbitrary calendar spray is not equivalent |
| Residue/tillage | `src/farmbench/engine/timing-curves.ts:1067 / crop-operations.ts#applyFieldOperationCompletion` | source-verified | winter_wheat in mulch set; no-till refuses `till` |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- Blocked work stays recoverable and is keyed by order id.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
