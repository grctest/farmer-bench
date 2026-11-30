# Gate 09 — Settled and durable

Recovery cash, expense, indemnity, liability, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Single validated dispatch path for every recovery and sale | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration/availability predicate | One registry, one schema export; no duplicate recovery registrations | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Handler | Invariants asserted at commit boundaries after each transition | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Balanced ledger appends; NAV recomputes from persisted state only | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Scheduler/Night caller | Duplicate treatment, cleanup, repair, drying, replant, and replay settle once | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Persisted state | Snapshots dedupe on `(run_id, tick, state_hash)` with digest verification | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `src/farmbench/engine/facade.ts#stateHash` |
| Observation/alert | Unique notice ids prevent duplicate recovery/damage warnings on replay | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Recovery action | Residue pass credit, fail write-down, and bucket cap apply exactly once | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` |
| Buyer/disposal gate | Inventory removal consumes quantity once per settled sale | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Ledger/NAV settlement | NAV and liquidation NAV reconcile without compounding or duplication | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (`lat.md/remediation-state.md#Canonical state and persistence`)
