# Gate 9 — Settled and durable

**Verdict: pass.**

Repair cash, yield/quality loss, indemnity and NAV post once and survive snapshots, replay and rollover.

| Field | Trace |
|---|---|
| Public tool/action and schema | repair, insurance, harvest, sell tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Scheduler/Night caller | Night repair stamp, insurance settlement |
| Persisted state | ledger postings, field stamps, insurance markers |
| Observation/alert | repair/settlement notices |
| Recovery action | n/a |
| Buyer/disposal gate | lien guard on sale |
| Ledger/NAV settlement | balanced postings, once-keys |
| Exact source symbol | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`; `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` |
| Evidence class | source-verified |

Notes: burst repair costs sum from the outcome authority (`totalBurstRepairCostCents`)
rather than a duplicated constant, and the posted-cost marker blocks a second charge.
