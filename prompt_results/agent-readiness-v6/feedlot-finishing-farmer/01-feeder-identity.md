# 103 Stage 1 — Feeder identity

Question: does `buyLivestock` stamp a valid feeder age and `FEEDLOT_PURCHASE_WEIGHT_KG` set opening weight, with no invalid birth year or invented heavy animal?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `buy_livestock` order 81.1, domain livestock, phase M/A/E, no `available` gate (`tools/livestock/livestock.ts:97-108`); invoke → `buyLivestock` | Pass |
| Reachable | No livestock prerequisite on buy (correct: first herd); handler enforces cash (`registry-livestock-sales.ts:1906-1917` INSUFFICIENT_FUNDS) and housing cap before mutation | Pass |
| Executed | `buyLivestock` in `registry-livestock-sales.ts`; feedlot age = `max(WEAN_MIN_AGE_DAYS['feedlot']=180, ageFromWeightDays('feedlot',380))` (:1843-1849), persisted weight = `FEEDLOT_PURCHASE_WEIGHT_KG` (:1850-1851); caller `ageDays/adult/bred` are ignored args (:1816-1823) | Pass |
| Effective | `FEEDLOT_PURCHASE_WEIGHT_KG=380` (`engine/livestock-growth.ts:45`); same constant feeds `COHORT_START_WEIGHT_KG['feedlot']` (`livestock-health.ts:291`) and `CALIBRATED_START_WEIGHT_KG` (`livestock.ts:66-74`) — one authority, no invented heavy animal | Pass |
| Observable | Purchase result carries housing/cost data; `cohortStatus` readout uses the same start weight (`livestock-health.ts:361-362`) | Pass |
| Settled/durable | Catalog price 120000¢/head (`animals.json:75`) × head + starter feed debit cash/ledger in handler; herd persists `avgWeightKg=380`, `daysSinceBirth≈180` | Pass |
| Repeatable | Second batch is a separate herd via same handler; no singleton lock found | Pass (runtime not probed) |

Notes (source-derived arithmetic): `ageFromWeightDays(feedlot,380)` on the Gompertz curve (`livestock-growth.ts:208-227`) is <180, so the stamped age is the 180-day wean floor — a valid feeder age, not a birth-year-dependent value. Catalog feedlot row has no `purchase_age_days`/`adult` (`animals.json:60-76`), so the fallback branch (:1852-1863) is the live one.

**Stage verdict: Fully functional (source-verified). Runtime not re-probed.**
