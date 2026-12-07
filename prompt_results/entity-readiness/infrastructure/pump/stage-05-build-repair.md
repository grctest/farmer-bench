# Stage 5 — Build, repair and condition restoration

Repair must restore condition to 100 and clear failure; a completed `construct` work order must restore a bounded 10 points, idempotently, without a second cash charge; a failed job must not grant condition for free.

## Verdict

**Fully functional for the repair/construct mechanics** (with a NAV-retention caveat noted under stage 9). Repair and construction are idempotent and cash-safe, and a rejected job grants nothing.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `repairInfrastructureAsset` sets condition 100, `failed:false`, posts recorded repair cost, no-op if not failed and already 100 | `src/farmbench/engine/infrastructure-assets.ts:964-1021` (guard 975) | source-verified |
| `clearLinkedStorageFailure` restores a linked storage asset to 100, clears failure, posts no second charge | `src/farmbench/engine/infrastructure-assets.ts:936-961` | source-verified |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:110` | source-verified |
| `applyInfrastructureConstruction` is idempotent on `lastConstructWorkOrderId`, caps at 100, does not post cash, emits a constructed notice | `src/farmbench/engine/infrastructure-assets.ts:1031-1117` (guard 1048-1059) | source-verified |
| Construct work order effect `construct_infrastructure` bound by `assetId`, gain forced to the published 10 | `src/farmbench/tools/registry-work-orders.ts:407-433` (caller gain ignored at 409-412) | source-verified |
| `repair_infrastructure_asset` with a work-order id requires a completed construct order bound to the asset; rejects otherwise | `src/farmbench/tools/registry/infrastructure.ts:265-325` | source-verified |
| Cash repair path rejects when not needed, insufficient cash, or unknown id | `src/farmbench/tools/registry/infrastructure.ts:326-356` | source-verified |

## Trace

- **Public tool/schema:** `repair_infrastructure_asset` (`assetId`/`asset_id`, `work_order_id`/`order_id`); `construct` work order via `create_work_order`-family with `assetId`/`asset_id`.
- **Registration/availability predicate:** asset must exist; work-order path requires a completed bound construct order.
- **Handler:** `repairInfrastructureAsset` or `applyInfrastructureConstruction`.
- **Engine mutation:** asset condition/failure and idempotency stamps.
- **Scheduler/Night caller:** the construct order runs through the scheduler; restoration is triggered by the repair tool after completion (explicit activation path documented in the tool description).
- **Persisted state/invariants:** `lastConstructWorkOrderId`, `lastConstructMachineId`.
- **Observation/alert:** `INFRASTRUCTURE_CONSTRUCTED` / success data with `conditionGainApplied`.
- **Ledger/NAV settlement:** cash repair posts `repairs` debit; construction posts no second cash entry.
- **Exact symbols:** `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`.
- **Evidence class:** source-verified.

## Notes

- `applyInfrastructureConstruction` only clears `failed` when the resulting condition is above the 20% threshold (`restored` at line 1064-1065); a still-below-threshold asset remains failed, which is consistent with the service threshold.
- The construct path is a two-step activation (complete order, then call the repair tool with its id). It is actionable but not automatic; an agent that completes the order and never calls repair gets no condition.
