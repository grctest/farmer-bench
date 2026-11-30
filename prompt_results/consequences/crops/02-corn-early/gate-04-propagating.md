# Gate 04 — Propagating — corn_early

Gate statement: hybrid failures reach neighboring corn, shared capacity, bins, buyers, and liabilities through real callers without erasing identity.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Shared machine/crew orders; shared bin intake; specialty/commodity sales |
| Registration/availability predicate | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` |
| Handler | `src/farmbench/engine/crop-completion-harvest.ts` (`harvestToInventory`); `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` to successors; `src/farmbench/engine/yield.ts#continuousCornYieldFactor` counts corn/corn_early together; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` in shared bins |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/pests.ts#advancePestPressure` |
| Persisted state | Neighbor pressure, mixed-bin grades, `ip_corn` buyer standing |
| Observation/alert | `src/farmbench/engine/pests.ts#pestObservationAlerts`; heating `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Recovery action | Per-field spray; segregation; disposal — identity retained throughout |
| Buyer/disposal gate | Hybrid lots settle at the 195 bu/ac ceiling through `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; IP outlet via `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | Per-entity costs once; NAV reflects downgrades (`src/farmbench/engine/scoring.ts#computeNav`) |

Verdict: Pass
Evidence class: source-verified.
