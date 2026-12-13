# Gate 3 — Progressive and bounded

**Verdict: pass with the grace caveat (source-verified).**

| Quantity | Growth | Clamp / cap | Source |
|---|---|---|---|
| Mite level | `daily_mite_growth 0.001` × health feedback × seasonal factor | `[0,1]` | `bees.ts#updateColony`; `apiary-quality.ts#varroaSeasonFactor` |
| Mite health debit | `-0.5`/tick above threshold; `+1` below | floor 0, ceiling 100 | `bees.ts#updateColony`; `MITE_HEALTH_DEBIT_THRESHOLD` 0.5 |
| Starvation | `-0.25` health/tick, population ×0.998 | only while `starvationTicks < WINTER_STARVATION_GRACE_TICKS` 28 | `bees.ts#WINTER_STARVATION_*`; `bees-winter-storage.ts` (:77-88) |
| Winter deficit assessment | shortfall fraction | `min(1, deficit/ration)` | `bees-winter-storage.ts` (:56-70) |
| Smoke taint | risk per smoke day | `[0,100]`; mitigation 25% | `apiary-quality.ts#smokeHoneyTaintRisk`, `#SMOKE_TAINT_MITIGATION_PCT` |
| Honey storage loss | weather-driven | grade steps down only | `apiary-quality.ts#advanceHoneyStorage` |
| Queenless decline | `queenless_population_loss_per_week 0.075` | population floor 0 | `apiary.json`; `bees.ts#updateColony` |
| Split readiness | health/population/syrup gates | `SPLIT_MIN_HEALTH_PCT` 50, pop 10000, 5 kg, recovery 25 d | `apiary-gates.ts#splitGate` |
| Predation/colony events | n/a (no predator events on bees) | n/a | n/a |
| Oversupply discount | market surplus | `HONEY_OVERSUPPLY_DISCOUNT_SHARE` 0.25 | `bees.ts#resolveHoneyOversupply` |
| Carry-over storage | per lb per week | `3c` | `bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` |
| Drift exposure | deposition × severity | `[0,1]` | `bees.ts#beeDriftExposureFactor` |

Caveat: once the 28-tick grace is exhausted, no further mid-season starvation debit occurs until the day-365 / nectar-start assessment (HB-03). Evidence class: source-verified; no seeded run.
