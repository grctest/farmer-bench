# Stage 4 — Colony poisoning (beekeeper coordination)

**Intent.** `spray_adjacent` exposure in `createApiarySystem` must damage colony strength and honey gain.

**Source-verified chain.** `bees.ts:1021-1051` rolls drift when: `(placement === 'spray_adjacent' || siting.code === 'SITING_SPRAYER_ROUTE')`, an active spray order on the field, not already exposed that day, **not coordinated**, and `uniform(...) < driftProbability`. On hit: `lastDriftExposureOrdinal` set, `driftHealthLoss = rules.spray_drift_health_loss_points` (catalog 5), health reduced at `:1143-1148`, and `beekeeperFallout` standing hit accrued (`:1042-1050`). Honey gain is reduced through `forageWeather * (1 - sitingHazard)` (`:1123`) and `nectarFlow` scaled by `(1 - sitingHazard)` (`:1103-1113`); `sitingHazard` for spray-adjacent is 0.15 (`:1053-1055`, `apiary-quality.ts:705-714`).

**Verdict:** colony damage and honey loss are real. The trigger is narrow (exact placement/seam + active spray order + roll), so a careless spray beside an unregistered hive can escape harm — see stage 3 fix.
