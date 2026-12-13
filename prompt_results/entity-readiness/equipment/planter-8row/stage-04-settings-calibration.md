# Stage 4 - Settings and calibration: best and worst

**Verdict: Partially functional** (source-verified; Medium calibration-debt gap).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `planter` calibration kind, 365-day interval, 1 worker-hour | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`planter: 365`), `#CALIBRATION_WORKER_HOURS` | source-verified |
| Overdue -> population error | `#planterSeedErrorPct`, `#UNCALIBRATED_SEED_ERROR_PCT` | source-verified |
| Population error -> uneven-emergence penalty | `#unevenEmergencePenaltyPct` | source-verified |
| Consumed by stand creation | `src/farmbench/engine/crop-completion.ts` (`planterPopulationFactor = populationFactor x (1 - seedErrorPct)`, `seedQuality x (1 - emergencePenalty)`) | source-verified |
| `PLANTER_UNCALIBRATED` notice | `src/farmbench/engine/machinery-system.ts` (plant order, overdue), `src/farmbench/engine/observe-alerts.ts` (`calibrate_equipment`) | source-verified |
| Calibration tool charges 1 h once | `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`) | source-verified |

## Finding

- **PL-F01 (Medium)** - NEW-CAL-DEBT: a brand-new planter is minted with no `calibrationDays` entry (`src/farmbench/tools/registry/machinery.ts` machine construction), and `calibrationOverdue` returns true for a null/undefined last-calibrated ordinal (`src/farmbench/engine/calibration.ts`). The first planting therefore suffers the full population error and emergence penalty until the agent pays the 1 h calibration. The resolution note "applyPlantCompletion reads the bound planter calibration stamp" is true, but the day-0 debt remains.

## Notes

- Best: calibrate before the first planting; freshly calibrated gives zero seed error and no emergence penalty.
- Worst: overdue calibration is a real stand loss (population and seed quality), not a display-only notice.
