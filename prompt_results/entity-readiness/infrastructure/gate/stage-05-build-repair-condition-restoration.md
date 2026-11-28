# Stage 05 — Build, repair and condition restoration (gate)

**Intent.** Direct repair restores condition to 100 and clears failure; a construct work order restores +10 idempotently.

| Gate | Current source | Result |
|---|---|---|
| Tool | `repair_infrastructure_asset` (infrastructure.ts 59.93), aliases `work_order_id`/`order_id` | Pass |
| Guards | `UNKNOWN_ID`, `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`; all non-destructive | Pass |
| Direct repair | `repairInfrastructureAsset` (498-555): condition 100, `failed:false`, one `repairs`/`cash` pair | Pass |
| Work-order helper | `applyInfrastructureConstruction` (565-651) + `CONSTRUCT_CONDITION_GAIN_PCT=10`, stamped once | Pass |
| Reachability | `createOperationWorkOrder` requires `structureId` (registry-work-orders.ts 335-341); completion dispatches only `construct_structure` (crop-operations.ts 1216-1225); order-to-asset binding unchecked | F-01 |
| Linked storage | `clearLinkedStorageFailure` applies to bins/silos, N/A to gate | Pass (N/A) |

**Evidence matrix:** direct restore + cash [source-verified Pass]; gain=10 [source-verified Pass]; idempotency stamp [source-verified Pass]; order creation needs structure [source-verified F-01]; completion dispatch [source-verified F-01].

**Findings:** F-01 (High). **Regression:** + direct repair -> 100 + one ledger; (post-fix) work-order repair -> +10, no cash, one stamp; - replayed/other-structure order -> no mutation.
