# Stage 05 — Build, repair and condition restoration

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `repairInfrastructureAsset` sets condition 100, `failed:false` | `engine/infrastructure-assets.ts#repairInfrastructureAsset:498-555`, state at `510-520` | Plus inspection stamps and optional work-order/machine ids | S |
| `clearLinkedStorageFailure` does same for linked asset | `infrastructure-assets.ts:470-495` | Only for failed linked `grain_bin`/`silo`, no second cash post | S |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction` idempotent | `infrastructure-assets.ts:89,940-1061`, idempotency at `968-972` | Gain clamped 0..100; one `lastConstructWorkOrderId` per structure; called from `crop-operations.ts:1213-1219` on `construct` completion | S |
| Asset-side construct path | `infrastructure-assets.ts#applyInfrastructureConstruction:565-651`, handler `infrastructure.ts:245-295` | Requires a **completed** `construct` work order; +10 condition; idempotent on `lastConstructWorkOrderId`; no second cash charge | S |
| Failed job grants no free condition | `infrastructure.ts:253-263` returns `PRECONDITION_FAILED` with `enablingTool:'start_work_order'` | No state mutation on incomplete/failed order | S |

## Complete trace

- **Tool / action**: `repair_infrastructure_asset` with optional `work_order_id`/`order_id` (`infrastructure.ts:245`); `start_work_order`/`construct` for the work-order path.
- **Handler**: cash path checks `NO_REPAIR_NEEDED` (`297-303`), `INSUFFICIENT_CASH` (`304-310`) then `repairInfrastructureAsset`; construct path calls `applyInfrastructureConstruction`.
- **Engine mutation**: `repairs`/`cash` ledger pair at recorded `repairCostCents` (`infrastructure-assets.ts:523-542`) only on the cash path; service derates reapplied.
- **Scheduler / Night caller**: work-order completion in `crop-operations.ts#applyFieldOperationCompletion:1211-1219`.
- **Persisted state / invariants**: condition/failure stamps, `lastConstructWorkOrderId`; invariant checks bounds.
- **Observation / alert**: `INFRASTRUCTURE_CONSTRUCTED` notice (`infrastructure-assets.ts:632-645`).
- **Ledger / NAV**: single repair posting; NAV restored by condition scaling (stage 09).
- **Evidence class**: S; no runtime probe.
