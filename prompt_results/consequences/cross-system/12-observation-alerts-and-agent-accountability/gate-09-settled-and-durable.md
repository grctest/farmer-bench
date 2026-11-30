# Gate 09 — Settled and durable

Outcomes post once under dedup and replay; notice ids are unique and standing/NAV reconcile with or without the warning acted upon.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Single validated dispatch path for observation, recovery, and sale | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Registration/availability predicate | One registry and one schema export; reflection retries reuse commits | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Handler | Commit boundaries assert invariants after each transition | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Balanced ledger appends; replay reuses identical commits | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Scheduler/Night caller | Duplicate dispatch and reflection retry cannot double-post cash or notices | `src/farmbench/engine/facade.ts#stateHash` (canonical hash pins identity) |
| Persisted state | Snapshots dedupe on `(run_id, tick, state_hash)` with digest verification | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Observation/alert | Duplicate settlement/damage notices on one tick dedupe to a single warning | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Recovery action | Recovery completion posts once per job/order/course | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Buyer/disposal gate | Inventory removal consumes quantity once per settled sale | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Ledger/NAV settlement | Validity release reconciles standing and NAV without double-count | `src/farmbench/validity/gates.ts#evaluateValidityGates`, `src/farmbench/validity/gates.ts#validityReleaseReport`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (`lat.md/remediation-state.md#Canonical state and persistence`)
