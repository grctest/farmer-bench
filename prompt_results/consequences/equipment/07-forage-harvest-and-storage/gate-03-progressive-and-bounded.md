# Gate 03 — Progressive and bounded

Wither, rain loss, heating and rot, feed decline, wear, fuel, and debt worsen under explicit clamps and integer quantities.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated exposure accrues without caller re-entry via Night | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Severe-moisture threshold and combustion cap bound loss | `src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`, `src/farmbench/engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE` |
| Handler | Completion handler rounds kg and cents to integers | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` |
| Engine mutation | Wither, rain grade, bale quality, maturity feed factor all clamped | `src/farmbench/engine/forage.ts#witherGrazedForage`, `src/farmbench/engine/harvest.ts#forageGradeAfterRain`, `src/farmbench/engine/forage.ts#forageBaleQualityFactor`, `src/farmbench/engine/crop-quality.ts#forageMaturityFeedFactor` |
| Scheduler/Night caller | Night applies heating/combustion and monthly storage rot once per pass | `src/farmbench/engine/forage.ts#advanceForageNight` |
| Persisted state | Drought wither share per day bounded; storage capacity in kg | `src/farmbench/engine/forage.ts#DROUGHT_WITHER_SHARE_PER_DAY`, `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG` |
| Observation/alert | Alerts re-derive from worsening persisted moisture/grade/cover | `src/farmbench/engine/forage.ts#forageAlerts` |
| Recovery action | Testing turnaround (3 days) and cost bound recovery timing | `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS`, `src/farmbench/engine/forage.ts#FORAGE_TEST_COST_CENTS` |
| Buyer/disposal gate | Grade and price factor floors stop unbounded devaluation | `src/farmbench/engine/harvest.ts#FORAGE_EARLY_PREMIUM` |
| Ledger/NAV settlement | Wear, fuel-reserve stall, and repair downtime use bounded integer math | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |

Verdict: Fully functional

Evidence class: source-verified
