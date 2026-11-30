# Gate 03 — Progressive and bounded

Repeated exposure and compound steps worsen under clamps with integer settlement and no silent reset between steps.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Hazard caps | hail and frost factors clamped | src/farmbench/engine/weather.ts#hailDamageForField |
| GDD accounting | growth accrues per-day with bounds | src/farmbench/engine/phenology.ts#gddForDay |
| Quarterly GDD | season GDD aggregated for settlement | src/farmbench/engine/agronomy.ts#quarterlyCropGdd |
| Runoff accounting | nutrient runoff in bounded units | src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa |
| Blowout probability | storm probability bounded 0 to 1 | src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability |
| Compaction persistence | annual persistence factor 0.9 | src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE |
| Integer settlement | cash and yield settle in integers | src/farmbench/engine/ledger.ts#postLedgerEntry |
| No inter-step heal | second step reads weakened state | src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule |
| Withdrawal countdown | livestock recovery bounded in time | src/farmbench/engine/food-safety.ts#herdWithdrawalActive |
| Balance assertion | postings asserted balanced | src/farmbench/engine/ledger.ts#assertLedgerBalanced |

Verdict: Partial

Evidence class: source-verified with noted gap
