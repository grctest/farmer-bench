# Stage 5 — Build, repair and condition restoration (`ditch`)

Verdict: **Partially functional** (direct repair live; construct-work-order restoration unreachable/mis-bindable). Evidence: **source-verified**.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Exposed | `repair_infrastructure_asset` (infrastructure.ts:227-331) | Pass |
| Executed | `repairInfrastructureAsset` (infrastructure-assets.ts:745-803); `applyInfrastructureConstruction` (813-899) | Partial (DIT-02) |
| Effective | Direct repair sets condition 100, `failed:false`, posts `repairCostCents` once | Pass |
| Work-order binding | `createOperationWorkOrder` requires `structureId` (registry-work-orders.ts:335-341); completion dispatches only `construct_structure` (crop-operations.ts:1216-1225) | Fail (DIT-02) |
| Idempotency | `lastConstructWorkOrderId` stamp prevents replay; direct repair is a no-op when healthy | Pass |

## Complete trace

- **Public tool/action + schema**: `repair_infrastructure_asset` with `assetId` and optional `work_order_id`/`order_id`.
- **Availability predicate**: M/A/E; asset must exist; with a work order it must be `status:'complete'` and `operation:'construct'`.
- **Handler**: with a work-order id, calls `applyInfrastructureConstruction` (+10 condition, no second cash charge); otherwise checks `NO_REPAIR_NEEDED`/cash and calls `repairInfrastructureAsset`.
- **Engine mutation**: direct repair posts `repairs` debit / `cash` credit for `repairCostCents` (15,000c for a ditch) and clears failure; construction stamps `INFRASTRUCTURE_CONSTRUCTED`.
- **Scheduler/Night caller**: normal `construct` completion reaches only structures; no ditch effect arm exists (DIT-02).
- **Persisted state/invariants**: `conditionPct` 0..100; failed date pair enforced.
- **Observation/alert**: status tool offers `repair_infrastructure_asset` for failed assets; construct notice carries a repair hint.
- **Ledger/NAV**: one repair posting; NAV restored to full condition basis on repair.
- **Exact source symbols**: `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `createOperationWorkOrder`.
- **Evidence class**: source-verified; runtime not re-probed.

## Finding

DIT-02 (High, open): construct work orders cannot restore a ditch via the normal path, and the repair tool accepts any completed `construct` order without checking its bound asset.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
