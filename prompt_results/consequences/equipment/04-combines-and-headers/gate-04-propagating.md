# Gate 4 — Propagating (combines and headers)

Real paths reach the paired header/combine, trucks, bins/dryer, lots, crops, workers, contractors and shared harvest capacity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Combine plus header bound to one harvest order; either stops it | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` pairing stamp |
| Registration/availability | Working-machine and working-header resolution gate dispatch | `src/farmbench/engine/machinery-system.ts#workingMachineId` (local), `#workingHeaderMachineId` (local) |
| Handler | Header mismatch evaluated per crop at order build | `src/farmbench/engine/harvest.ts#headerMismatchAtOrder`, `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop` |
| Engine mutation | Harvest completion fans out to lots, storage and ledger | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Scheduler/Night caller | Orders advance/complete; carry-over auto-resumes paused harvest | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (committed-artifact), `#completeWorkOrder` (committed-artifact), `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Storage capacity and occupancy gate unload across structures | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure` |
| Observation/alert | Operator qualification gates harvest operators | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Recovery action | Custom hire replaces lost harvest capacity inside window | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` |
| Buyer/disposal gate | Forage price factor shows cross-enterprise coupling pattern | `src/farmbench/engine/harvest.ts#foragePriceFactor` (committed-artifact) |
| Ledger/NAV settlement | Lot creation, fuel, repair and drying post to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
