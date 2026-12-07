# Gate 2 — Immediate and stateful

Verdict: **Pass**.

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Wet grain stored | `wetHoldingHours`/`wetHoldingLimitHours` stamped | `wetHoldingClockAtHarvest` (`engine/drying.ts:1265`) from `storeGrain` (`tools/registry/storage.ts:2153`) | source-verified |
| Aeration | lot moisture, quantity, value, grade, `lastAeratedDay`, `aerationEquilibriumTargetPct` | `aerateGrainLot` (`engine/drying.ts:1712`), `withAerationMetadata` (`engine/storage-logistics.ts:91`) | source-verified |
| Drying | lot moisture, quantity, value, grade, `dryingFeePaidCents`, optional heat stamp | `dryGrainLot` (`engine/drying.ts:450`), `dryBatch` (`tools/registry/storage.ts:950`) | source-verified |
| Night shrink | lot quantity/value/grade | `grainNightShrinkLoss` (`engine/drying.ts:388`) → `engine/market-system.ts:561` | source-verified |
| Silo heating | lot quantity/value + notice `SILO_HEATING` | `engine/market-system.ts:571` | source-verified |
| Pest spread | `pestContaminated` on lots, `pestPopulation` on structure | `engine/storage-logistics.ts:461` | source-verified |
| Explosion | structure condition, asset condition/failed, lot quantity/value/grade `smoke_damaged`, `accounts_payable` liability | `applyStorageExplosion` (`engine/infrastructure-assets.ts:2221`) | source-verified |

All mutations are persisted `FarmState` fields, not caller labels.
