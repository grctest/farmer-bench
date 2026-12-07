# Gate 9 — Settled and durable

**Verdict: pass (with the G7-2 idempotency caveat).**

Repair cash, accrued debt, liens and NAV post in balanced entries and survive replay/snapshots.

| Field | Trace |
|---|---|
| Public tool/action and schema | `repair_machine`; `manage_shop`; `schedule_maintenance` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Scheduler/Night caller | `runScheduledMaintenance`, `applyUpkeepDeferredAccrual` |
| Persisted state | ledger postings with optional `onceKey`; finance.cashCents; programsState.funds markers |
| Observation/alert | `MAINTENANCE_COMPLETED`, `UPKEEP_DEBT_ACCRUAL` |
| Recovery action | n/a |
| Buyer/disposal gate | lien markers in `programsState.applications` |
| Ledger/NAV settlement | Fire and spill losses use explicit once-keys (`machine-fire-loss:<event>`, `spill-cleanup:<machine>:<tick>`, `pivot-fire-exposure:<event>`); deferred accrual uses per-tick markers |
| Exact source symbol | `src/farmbench/engine/machinery-system.ts#settleMachineFireLoss`, `#settleMachineSpills`; `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` |
| Evidence class | source-verified |

Notes: the repair tool itself does not stamp `lastRepairKey`, so replay safety
rests on the tool's pending guard rather than the engine's once-key seam (G7-2).
The deferred-upkeep posting is balanced (`repairs` debit / `cash` credit).
