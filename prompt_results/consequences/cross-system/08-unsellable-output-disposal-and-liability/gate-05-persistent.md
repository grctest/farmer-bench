# Gate 05 — Persistent

Gate 5 requires that unsound grades, holds, waste markers, claim keys, standing and liabilities survive their documented windows.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Unsound persists | Unsound grades survive ticks, phases and rollover | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |
| Hold persists | Holds and withdrawals survive their windows | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Waste persists | Waste markers and duties survive rollover | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Claim persists | Claim keys survive replay and rollover | `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` |
| Standing persists | Standing and liability survive rollover | `src/farmbench/engine/community.ts#adjustNeighbourStanding` |
| Donation history | Transfer-id history survives intake-capacity reset | `src/farmbench/engine/community.ts#deriveDonationTransferId` |
| Cap reset | Intake reset restores capacity without clearing history | `src/farmbench/engine/community.ts#resetFoodBankIntake` |
| Cap bound | Daily intake cap bounds gifts | `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` |
| Intake assert | Intake assertion guards the cap | `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` |
| Snapshot4 | Snapshots preserve waste and claim truth | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |

Verdict: Pass

Evidence class: source-verified
