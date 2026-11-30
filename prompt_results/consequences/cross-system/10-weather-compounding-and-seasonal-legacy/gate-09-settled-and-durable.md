# Gate 09 — Settled and durable

Repair cash, yield/quality loss, indemnity, liabilities, and NAV post exactly once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All mutations flow through the validated dispatcher path | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration/availability predicate | Single registry; schemas exported once, no duplicate registrations | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Handler | Commit boundaries assert invariants after every state transition | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Ledger appends balanced entries; NAV recomputes from persisted state | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Scheduler/Night caller | Duplicate event, blowout, burst, replant, and claim hooks settle idempotently | `src/farmbench/engine/events.ts` (campaign guards), `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` |
| Persisted state | Snapshots dedupe on `(run_id, tick, state_hash)` with digest verification | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `src/farmbench/engine/facade.ts#stateHash` |
| Observation/alert | Notice ids are unique; replay does not duplicate warnings | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Recovery action | Repair completion and replant completion post once per job/order | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Buyer/disposal gate | Sale settlement consumes inventory quantity once | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Ledger/NAV settlement | NAV, liquidation NAV, and residue buckets reconcile without double-count | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (`lat.md/remediation-state.md#Canonical state and persistence`)
