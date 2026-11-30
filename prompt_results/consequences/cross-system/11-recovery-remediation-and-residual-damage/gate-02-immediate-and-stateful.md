# Gate 02 — Immediate and stateful

Recovery's first effect changes persisted treatment, hold, residue, repair, grade, stand, or head state; no remedy is notice-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Parasite, husbandry, sprayer, shop, storage, and logistics tools post mutations | `src/farmbench/tools/livestock/registry-livestock-parasites.ts` (via `recordTreatment`), `src/farmbench/tools/registry/sprayer-hygiene.ts`, `src/farmbench/tools/registry/shop.ts`, `src/farmbench/tools/registry/storage.ts` |
| Registration/availability predicate | Arg keys normalized; schemas exported from the single registry | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Handlers write treatment records, contamination removal, and job state | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/sprayer-hygiene.ts#recordContamination`, `src/farmbench/engine/shop.ts#openRepairJob` |
| Engine mutation | Drench efficacy, rinsate disposal, field-operation completion mutate first | `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Scheduler/Night caller | Work-order completion advances order state durably | `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Persisted state | Withdrawal stamps, residue debits, repair records, dried grades persist | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Observation/alert | First post-recovery observation reads the mutated hold/grade/residue truth | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#observationDelta` |
| Recovery action | Repair completion and head/block removal write down value immediately | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Buyer/disposal gate | Withdrawn or residue-flagged output stays blocked at the first attempt | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | First cash movement posts balanced and hash-stably | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/facade.ts#stateHash` |

Verdict: **Fully functional**

Evidence class: source-verified
