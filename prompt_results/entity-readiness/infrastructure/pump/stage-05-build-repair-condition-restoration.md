# Stage 05 — Build, repair and condition restoration (pump)

**Intent.** Direct repair restores 100/clears failure; construct work order restores +10 idempotently.

| Gate | Current source | Result |
|---|---|---|
| Tool | `repair_infrastructure_asset` (59.93), aliases `work_order_id`/`order_id` | Pass |
| Guards | `UNKNOWN_ID`/`NO_REPAIR_NEEDED`/`INSUFFICIENT_CASH`/`PRECONDITION_FAILED`, non-destructive | Pass |
| Direct repair | `repairInfrastructureAsset` (498-555): 100, `failed:false`, one repairs/cash pair | Pass |
| Work-order helper | `applyInfrastructureConstruction` (565-651), gain 10, one stamp | Pass |
| Reachability | `registry-work-orders.ts` 335-341 requires structure; `crop-operations.ts` 1216-1225 dispatches only structure effect; binding unchecked | F-01 |
| Linked storage | `clearLinkedStorageFailure` is bin/silo-only, N/A to pump | Pass (N/A) |

**Evidence matrix:** direct restore [source-verified Pass]; gain=10 [source-verified Pass]; idempotency [source-verified Pass]; order-needs-structure [source-verified F-01]; dispatch [source-verified F-01].

**Findings:** F-01 (High). **Regression:** + direct repair -> 100 + one ledger; work-order repair (post-fix) -> +10 no cash; - replay/other-structure order -> no mutation.
