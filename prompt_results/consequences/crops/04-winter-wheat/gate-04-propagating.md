# Gate 04 — Propagating — winter_wheat

Gate statement: wheat failures reach neighboring small grains, rotation successors, shared capacity, bins, straw buyers, and liabilities through real callers.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Shared combine/crew; shared bins; grain + straw sales |
| Registration/availability predicate | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` |
| Handler | `src/farmbench/engine/crop-completion-harvest.ts` (`harvestToInventory`, grain + at-most-one straw lot) |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` to the following crop; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`; `src/farmbench/engine/pests.ts#advancePestPressure` across small grains |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; Night heating contagion paths |
| Persisted state | Neighbor pressure, successor history, mixed-bin grades, straw-lot inventory |
| Observation/alert | `src/farmbench/engine/pests.ts#pestObservationAlerts`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Recovery action | Per-field spray; segregation; disposal |
| Buyer/disposal gate | Downgraded grain and straw settle lower at every outlet (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | Per-entity costs once; NAV reflects downgrades |

Verdict: Pass
Evidence class: source-verified.
