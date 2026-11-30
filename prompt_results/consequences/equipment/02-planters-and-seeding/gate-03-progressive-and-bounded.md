# Gate 3 — Progressive and bounded (planters/seeding)

Seed error, emergence loss, wear, fuel, compaction and breakdown worsen under explicit clamps and integer settlement; no instant arbitrary reset exists.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated planting with a lapsed `planter` debit re-applies the full error stack every order | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Registration/availability predicate | `calibrationOverdue('planter', ordinal, now)` lapses by ordinal arithmetic (never-calibrated = overdue day one) | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#UNCALIBRATED_SEED_ERROR_PCT` |
| Handler | 12% seed error squared into emergence penalty (`min(1, e^2)`); 8% planter fuel uplift stacked and capped at 1.0 total | `src/farmbench/engine/calibration.ts#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`, `#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`, `#calibrationFuelUpliftPct` |
| Engine mutation | `calibratedPlantingYieldFactor` (late/early penalty), `crustingEmergenceLossFraction` (rain x texture), `replantTriggered`, void `FINAL_PLANTING_VOID_FACTOR = 0.7` | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#FINAL_PLANTING_VOID_FACTOR` |
| Scheduler/Night caller | Wear/breakdown progress per tick via `breakdownHazard`/`rollBreakdown` with condition/hour/neglect/cold inputs | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown` |
| Persisted state | Wet planting compounds compaction (survives seasons); missed windows void establishment toward 0.7x | `src/farmbench/engine/soil-grading.ts#compactionUplift` |
| Observation/alert | Escalating lateness/stand-loss alerts precede the void/replant thresholds | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Recovery action | Recalibration zeroes only future error; replant pays full seed/cash/labour again with no refund of the failed stand | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | `repairValueGainCents` bounds healing; resale tracks worn condition monotonically | `src/farmbench/engine/machinery.ts#repairValueGainCents` |
| Ledger/NAV settlement | Integer-cent seed/fuel/repair postings; downtime and parts delays bound in days | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays` |

Miscalibration causes persistent uneven emergence and yield loss (not a one-tick blip);
breakdown hazard, fuel waste and compaction all grow with continued neglect under caps.

Verdict: **Fully functional**

Evidence class: source-verified
