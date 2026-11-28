# Stage 6: Planting calendar: right, too early, too late — winter wheat

**Stage verdict: Partially functional.** Aug 25-Oct 5 and day 290 are live, but the year-offset harvest is outside the default horizon.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/winter_wheat.json:11-31 / timing-curves.ts:907,985` | source-verified | Aug 25-Oct 5; optimum Sep 1-20; non-RMA final day 290 |
| Slopes/void | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:51-58 / #finalPlantingCoverage:969` | source-verified | optimum day 253, 0.002/0.005, 4 C soil gate, 0.7 void factor |
| Cross-year span | `src/farmbench/catalog/crops.ts#cropCalendarWindow:250-262 / observability.ts:1693-1707` | source-verified | `endDay = runDay(Jul 20) + 365 > 365`; `requiresMultiYear:true` |

## Complete end-to-end trace

- Planting: `plant_field`/`perform_work_order` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`; gated by `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:206`, `plantingDateYieldFactor:165`/`calibratedPlantingYieldFactor:404`, `finalPlantingCoverage:969` and `FINAL_PLANTING_VOID_FACTOR=0.7` (`:982`); work orders bind machine/operator or queue through `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- The clock rolls day 365 into `yearIndex+1/day 1` (`src/farmbench/engine/clock.ts:122-130`).

## Findings at this stage

WW-01: a 365-day run terminates before the harvest window; 730 days are required.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
