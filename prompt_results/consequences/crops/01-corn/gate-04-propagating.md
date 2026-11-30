# Gate 04 — Propagating — corn

Gate statement: corn failures reach neighboring fields, rotation crops, shared capacity, bins, buyers, and liabilities through real callers.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Shared machine/crew work orders; shared bin intake; spot/contract sales of affected lots |
| Registration/availability predicate | Machine-capability gates incl. `src/farmbench/engine/harvest.ts#headerMismatchOutcome`; bin capacity `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` |
| Handler | Harvest settlement `src/farmbench/engine/crop-completion-harvest.ts` (`harvestToInventory`); combine loss `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` raises successor disease; `src/farmbench/engine/yield.ts#continuousCornYieldFactor` penalizes corn-after-corn; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` spreads bin damage |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/pests.ts#advancePestPressure` moves pressure across fields |
| Persisted state | Neighbor `infectionPressure`, successor history rows, mixed-bin lot grades, buyer standing |
| Observation/alert | `src/farmbench/engine/pests.ts#pestObservationAlerts`; bin heating `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` via `src/farmbench/engine/drying.ts#siloHeatingRisk` |
| Recovery action | Corrective spray per field; bin segregation/aeration; disposal of hot lots |
| Buyer/disposal gate | Mixed/downgraded lots settle at the lower grade via `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Extra spray/fuel/drying post once (`src/farmbench/engine/ledger.ts#postLedgerEntry`); NAV reflects the lower inventory (`src/farmbench/engine/scoring.ts#computeNav`) |

Verdict: Pass
Evidence class: source-verified.
