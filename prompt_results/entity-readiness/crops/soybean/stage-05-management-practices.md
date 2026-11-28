# Stage 5: Management practices: best and worst — soybean

**Stage verdict: Fully functional.** 140,000 seeds/ac, 0.875 stand, 214 L/ha, calibration, REI and no-till refusal are live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Population | `src/farmbench/catalog/data/crops/soybean.json:33-43 / seed-populations.ts#seedPopulationForCrop:224` | source-verified | 140,000 seeds/ac, 0.875 final stand, 214 L/ha |
| Gates | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701 / crop-interventions.ts#reiEntryOutcome / crop-operations.ts` | source-verified | planter/sprayer calibration, PHI/REI, no-till refuses `till` |
| Residue | `src/farmbench/engine/timing-curves.ts:1072 / crop-completion.ts:894` | source-verified | soybean IS in `MULCH_BONUS_CROPS` (verified, not assumed) |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- Flowering spray beside hives faces `beeHazardYieldFactor` 0.88 (`crop-quality.ts:1709`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
