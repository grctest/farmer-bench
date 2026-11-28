# Stage 4 — Forced treatment (mite seasonality)

**Intent.** Treating with honey on the hive should condemn lots and dock standing (`lat.md/livestock.md#Apiary`, `lat.md/community-welfare.md`).

**Source-verified [S].** `forcedTreatmentCondemnsLot(supersOn)` (`operational-rule-helpers.ts:94`) returns `supersOn`; `forcedTreatmentCondemnsLot`-driven honey loss at `:45-49` returns `storedHoneyKg` when supers are on. `forcedTreatmentStandingHit():53` returns `FORCED_TREATMENT_STANDING_HIT`. `beekeeperFallout`/standing paths apply the dock.

**Findings.** No open finding at this stage — forced-treatment condemnation and standing hit are live and calibrated, confirmed this run (previously reported resolved; verified).
