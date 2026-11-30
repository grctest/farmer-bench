# Gate 4 — Propagating (tractors and drawbar implements)

A tractor or implement failure reaches its paired unit, queued operations, fields, crew capacity, fuel and contractors through traced callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Power-unit plus implement bound to one order; either can stop it | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` attachment stamp |
| Registration/availability | Working-machine and working-header resolution gate dispatch | `src/farmbench/engine/machinery-system.ts#workingMachineId` (local), `#workingHeaderMachineId` (local) |
| Handler | Attachment/power validation rejects incapable pairing | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#constructAttachmentGate` in application-constraints |
| Engine mutation | Machine physics uplift propagates weight/option cost to the order | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` |
| Scheduler/Night caller | Scheduler advances/completes orders; carry-over auto-resumes paused work | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Tillage settlement writes field-level compaction/residue/seedbed | `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Observation/alert | Operator qualification gates who can run the operation | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Recovery action | Custom hire replaces lost capacity inside the window | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` |
| Buyer/disposal gate | Resistance stamping shows cross-field coupling pattern for shared passes | `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`, `#crossFieldResistanceUplift` |
| Ledger/NAV settlement | Order fuel/wear/repair post to ledger and NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
