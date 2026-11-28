# Stage 6: Planting calendar: right, too early, too late — corn (field)

**Stage verdict: Fully functional.** Window, optimum, final day, slopes and soil gate are live; replant rebinds resources.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/corn.json:11-31 / RMA_CROP_PROFILES.corn:145` | source-verified | Apr 15-Jun 5; optimum Apr 25-May 20; RMA final day 151 |
| Slopes/gates | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:37 / #calibratedPlantingSoilTempGate / #finalPlantingCoverage:969` | source-verified | optimum day 121, 0.004 early/0.009 late, 10 C soil gate, 0.7 void factor |
| Replant | `src/farmbench/engine/timing-curves.ts#replantTriggered:568 / registry-work-orders.ts` | source-verified | replant rebinds seed, labour and machine |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- Insurance prevented-planting uses the same RMA day via `src/farmbench/engine/insurance-engine.ts#preventedPlantingCents`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
