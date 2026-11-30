# Gate 3 — Progressive and bounded

Mite growth, starvation, queenless decline, and winter loss worsen under explicit clamps with no instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated skipped feedings, treatments, and inspections across ticks | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | Per-phase chore cap (8) bounds direct-charge recovery per window | `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP` |
| Handler | Dearth grace 28 ticks then 0.25 health per tick; queenless 7.5% weekly loss; requeen recovery 25 days | `src/farmbench/engine/apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS`; `src/farmbench/engine/apiary-gates.ts#FORAGE_DEARTH_HEALTH_PER_TICK` |
| Engine mutation | Mite debit 0.5 per tick above 0.5 threshold; Varroa season curve scales growth | `src/farmbench/engine/bees.ts#MITE_HEALTH_DEBIT_PER_TICK`; `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor` |
| Scheduler/Night caller | Winter deficit assessed at day-365 and nectar-season nights; starvation between assessments | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Persisted state | Health clamped to >= 0; mite to <= 1; population and syrup bounded | `src/farmbench/engine/bees.ts#updateColony` |
| Observation/alert | Winter-risk and split-readiness bands publish from the same persisted inputs | `src/farmbench/engine/bees.ts#deriveSplitReady`; `src/farmbench/engine/bees.ts#deriveWinterRisk` |
| Recovery action | Treatment, feeding, and requeen gains bounded; history not erased | `src/farmbench/engine/bees.ts#updateColony` |
| Buyer/disposal gate | Grade C and processing outcomes persist into every outlet at bounded discounts | `src/farmbench/engine/apiary-quality.ts#honeyGrade`; `src/farmbench/engine/bees.ts#HONEY_OVERSUPPLY_DISCOUNT_SHARE` |
| Ledger/NAV settlement | Integer-cent settlement; oversupply and carryover storage priced per lb-week | `src/farmbench/engine/bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` |

Verdict: Pass
Evidence class: source-verified
