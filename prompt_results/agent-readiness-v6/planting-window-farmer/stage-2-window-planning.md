# Stage 2 — Window planning

Slopes, soil-temperature gates, frost-tender overrides, final-planting dates, remaining GDD, March-run-day to Jan-based conversion.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | planning helpers are internal, surfaced through `plant_field` warnings and `get_replant_advice` |
| Reachable | pass | `timingSlopeForCrop`, `calibratedPlantingCropForCrop` resolve from the crop id |
| Executed | pass | `plantingJanDay = janDayOfYearFromRunDay(completedClock.day)` (`crop-completion.ts:816`) |
| Effective | pass | `calibratedPlantingYieldFactor` (`timing-curves.ts:433`), `calibratedPlantingSoilTempGate` (`:453`), `finalPlantingCoverage` (`:1019`) |
| Observable/recoverable | pass | `past_final_planting` warning (`registry-work-order-planting.ts:347`) and `FROST_RISK` with override (`:1450`) |
| Settled/durable | pass | coverage state persisted into planting fitness at completion |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `plant_field` warns on cold seedbed (`registry-work-order-planting.ts:1351`), blocks only at zero predicted seed quality (`:1358`), and gates frost (`:1450`).
- Registration/availability: single `plant_field` entry (`field-work.ts:273`).
- Handler: `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`).
- Engine mutation: planting fitness product at `crop-completion.ts:826-833`.
- Scheduler/Night caller: work-order scheduler via `createOperationWorkOrder`.
- Persisted state/invariants: `finalPlantingCoverage` result folded into fitness (`crop-completion.ts:837-844`).
- Observation/alert: warnings list in the tool response.
- Ledger/NAV: indirect through yield.
- Source symbols: `calibratedPlantingYieldFactor` `timing-curves.ts:433`; `finalPlantingCoverage` `:1019`; `FINAL_PLANTING_VOID_FACTOR` `:1032`.
- Evidence class: source-verified.

The Jan-based conversion is applied consistently at both warning (`registry-work-order-planting.ts:345`) and settlement (`crop-completion.ts:816`).

Verdict: **Fully functional** (source-verified).
