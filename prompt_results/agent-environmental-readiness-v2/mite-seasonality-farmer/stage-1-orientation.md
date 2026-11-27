# Stage 1 — Orientation (mite seasonality)

**Intent.** See mite load, season and treatment windows via `get_bee_treatment_guard`, `get_apiary_quality` and alerts (`lat.md/livestock.md#Apiary`).

**Source-verified.** `get_bee_treatment_guard` is registered (`tools/livestock/bees.ts:23`) and reports `supersOn`/withdrawal prerequisites from `ApiaryState`. `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) returns `miteLevel`, `honeyWithdrawalUntilTick`, `honeyWithdrawalActive`, health and population. `apiaryAlerts` (`bees.ts:766-775`) publishes mite load plus the season factor in its message: `${mite}% in a ${season}% brood season: treat before the 50% damage gate`. `ApiaryObservation` (`observe.ts:948`) adds `varroaSeasonFactor` and `miteDynamics {accumulatedMiteGrowth, predictedThresholdDay, treatmentWindowOpen, withdrawalUntilTick}`.

**Finding (Medium).** The alert predicate (`bees.ts:767`) includes `varroaSeasonFactor >= 0.7` independent of mite level, so it fires through the whole warm season regardless of actual infestation. **Fix:** gate on `predictedThresholdDay` within a planning horizon.

**Finding (Low).** `get_apiary_quality` omits `varroaSeasonFactor` and `miteDynamics`. Fix: add them.

**Verdict:** all state needed is exposed somewhere; the alert is over-inclusive but not blocking.
