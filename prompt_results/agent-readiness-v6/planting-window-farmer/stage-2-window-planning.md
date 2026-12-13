# Stage 2 - Window planning

Per-crop planting slopes, calibrated soil-temperature gates, frost-tender overrides, final-planting dates, remaining GDD, and March-based run day vs Jan-based insurance date. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Planting slope | Yield factor from planting date is a calibrated pure curve consumed at crop completion | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`; `src/farmbench/engine/crop-completion.ts:826` | source-verified | Pass |
| Soil-temperature gate | Gated at planting acceptance against the calibrated per-crop minimum soil temperature | `timing-curves.ts#calibratedPlantingSoilTempGate`; `src/farmbench/engine/crop-zones.ts:378` | source-verified | Pass |
| Frost gate | `frostPlantingGate` reads persisted field/crop/frost state; a tender crop is blocked or overridden with a consequence | `src/farmbench/engine/water-rights.ts#frostPlantingGate`; `src/farmbench/tools/registry-work-order-planting.ts:137`; `water-rights.ts#FROST_TENDER_CROPS` | source-verified | Pass |
| Final planting date | Coverage and void factor derive from the final-planting date at completion | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `crop-completion.ts:836-841` | source-verified | Pass |
| Override consequences | A final-planting override is rejected (`finalPlantingOverride` -> `VALIDATION_ERROR`, "coverage is derived from published state") in both legacy and zoned paths - prior V28-01 fixed | `registry-work-order-planting.ts:1277-1288,1759-1773` | source-verified | Pass |
| Date conversion | Run days are March-based; `janDayOfYearFromRunDay` converts to Gregorian non-leap day-of-year and `runDayFromJanDayOfYear` is its inverse, over the fixed crop-year calendar | `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay` (`:243`), `#runDayFromJanDayOfYear` (`:256`), `#runDayFromCalendarDate` (`:131`) | source-verified | Pass |
| Insurance date | FSA election day is persisted and read back per crop/year with a null when absent | `src/farmbench/engine/programs.ts#fsaElectionDayFor` (`:146`) | source-verified | Pass |
| Warnings vs hard gates | Frost gate and soil-temperature gate are distinct refusals/overrides; low soil temperature blocks, frost-tender overrides carry a consequence rather than silently passing | `crop-zones.ts:378`; `water-rights.ts#frostPlantingGate` | source-verified | Pass |
| Remaining GDD | Season feasibility compares remaining days to the stand target GDD | `observability.ts#replantFeasibleForDay`; `src/farmbench/engine/phenology.ts#gddForDay` | source-verified | Pass |

## Notes

- Every timing helper named in the prompt has a production caller (source-verified), not just a test table.
- Date conversion is centralized in `core/calendar.ts`, so a March-based run day cannot be compared directly with a Jan-based insurance date (source-verified).
