# Stage 1 — Orientation (winter-colony-survival)

**Intent.** See colony strength, feed stores, queen status and mite load before winter (`lat.md/livestock.md#Apiary`, `lat.md/nutrient-herd-detail.md`).

**Source-verified.** `get_apiary_quality` → `foundation.ts#apiaryQuality:563` returns health, population, honeyKg, miteLevel, queenStatus, `beeFeedTicksRemaining`, `honeyWithdrawalActive`, `winterRisk` (`bees.ts#deriveWinterRisk:263`) and `splitReady`. `get_bee_treatment_guard` is registered (`tools/livestock/bees.ts:23`). `apiaryAlerts` (`bees.ts:728-845`) publishes feed-ETA (`:802-812`), queenless (`:794-801`), mite/season (`:766-775`), withdrawal and starvation notices. `ApiaryObservation` (`observe.ts:948`) additionally carries `starvationTicks`, `syrupReserveKg`, `winterFeedDeficitKg`, `springSurvivors`, `varroaSeasonFactor`, `miteDynamics` and `winterRisk`.

**Finding (Medium).** Feed ETA is in `get_apiary_quality`, but the actual reserve quantities (`syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`) are not — an agent cannot tell whether a long ETA comes from honey or syrup, nor whether a deficit is already accrued. **Fix:** add the three fields to `apiaryQuality`.

**Verdict:** adequate warning surface; the feed split is discoverable only through `get_observation`.
