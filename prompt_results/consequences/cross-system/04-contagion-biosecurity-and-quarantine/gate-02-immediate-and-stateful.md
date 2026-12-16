# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Disease stamps are persisted: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` stamps severity, remaining days and quarantine on `HerdState.disease` (committed-artifact magnitudes in `lat.md/livestock-systems.md`).
- Material-vector stamps: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` written by `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode` and `#transferMaterialVectorExposure` (idempotent key `MATVEC-<lot>-<year>-<day>`).
- Movement records: `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`, `#HERD_MOVEMENT_CAP`.
- Treatment records: `src/farmbench/engine/livestock-health.ts#recordTreatment` on `HerdState.treatments`; milk hold `HerdState.milkHoldUntilTick`; antibiotic screen `HerdState.antibioticScreenPositive`.
- Honey hold: `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick`, `#apiarySaleBlocked`.
- Dead stock and waste markers: `src/farmbench/engine/waste-system.ts` waste seam and notices.
