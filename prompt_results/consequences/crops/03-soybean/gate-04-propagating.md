# Gate 04 — Propagating — soybean

Gate statement: soybean failures reach neighbors, rotation successors, shared capacity, apiaries, bins, buyers, and liabilities through real callers.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Shared machines/crew; shared bins; apiary-adjacent sprays; specialty sales |
| Registration/availability predicate | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` |
| Handler | `src/farmbench/engine/crop-completion-harvest.ts` (`harvestToInventory`); `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Engine mutation | 40 lb/ac N credit to the successor (legume-credit boundary; consecutive-soybean guard); +2% rotation quality; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` (consecutive soybeans raise pressure without inflating credit); `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/pests.ts#advancePestPressure` |
| Persisted state | Successor N/quality ledger, neighbor pressure, apiary hazard, mixed-bin grades |
| Observation/alert | `src/farmbench/engine/pests.ts#pestObservationAlerts`; legume-credit and hazard notices |
| Recovery action | Per-field spray; segregation; document filing for specialty outlets |
| Buyer/disposal gate | Downgraded lots settle lower at every outlet (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | Per-entity costs once; NAV reflects N-credit value and downgrades |

Verdict: Pass
Evidence class: source-verified.
