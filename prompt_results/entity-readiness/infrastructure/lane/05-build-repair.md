# Stage 5: Build, repair and condition restoration

**Stage verdict: Fully functional (source-verified).** Paid repair restores condition to 100 and clears `failed`; a real, completed, asset-bound `construct` work order restores 10 points idempotently without a second cash charge; a failed/unbound job cannot grant condition. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Repair path A: paid `repair_infrastructure_asset`. Path B: create/activate a `construct_infrastructure` work order keyed by `assetId`, then claim its gain with `repair_infrastructure_asset work_order_id=<id>`. A failed job must grant nothing.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` (order 59.93), `create_operation_work_order` with `operation:'construct'`, `activate_work_order`/`start_work_order`. |
| Reachable | PASS | Paid repair needs `assetId` + cash; work-order path needs a `complete` `construct` order bound to the same `assetId`. |
| Executed | PASS | Handler validates binding then calls `repairInfrastructureAsset` or `applyInfrastructureConstruction`; work-order costs post via `postWorkOrderCosts`. |
| Effective | PASS | Paid repair → condition 100, `failed:false`; construct path → `min(100, condition+10)` with `lastConstructWorkOrderId` stamp. |
| Observable and recoverable | PASS | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` (unbound/failed job, `NO_CONSTRUCT_REMAINING`), `UNKNOWN_ID`; result echoes `conditionPct`, `conditionGainApplied`, `costCents`. |
| Settled and durable | PASS | Single repair ledger entry (`repairs` debit / `cash` credit); construct path posts no second cash; idempotency stamp prevents replay. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run; work-order price/delay is published, not caller-set. |

## Complete trace

- **Public tool / action + schema.** `registry/infrastructure.ts:298–414` `repair_infrastructure_asset` (action `repair_infrastructure`, phase `M/A/E`), aliases `assetId`/`asset_id`, plus `work_order_id`/`order_id` (`stringArgAny`, 316). `registry-work-orders.ts#createOperationWorkOrder` (822–906) builds the construct effect.
- **Registration / availability predicate.** Phase `M/A/E`; no domain gate. Work-order binding validated at creation (asset must exist, `registry-work-orders.ts:850–868`) and again at repair claim.
- **Handler.** `registry/infrastructure.ts:307–412`: unknown id → `UNKNOWN_ID`; with `work_order_id`, requires a `complete` `construct` order whose `effectData.kind === 'construct_infrastructure'` and `assetId` matches, else `PRECONDITION_FAILED` (330–343); calls `applyInfrastructureConstruction` (345–353), returning cost 0 (373); without a work order, guards `NO_REPAIR_NEEDED` (377–383) and `INSUFFICIENT_CASH` (384–393), then calls `repairInfrastructureAsset` (395).
- **Engine mutation.** `repairInfrastructureAsset` (`infrastructure-assets.ts:1003–1060`) sets `conditionPct:100`, `failed:false`, inspection stamps, optional work-order/machine stamps, clears notice stamps, and posts `repairs`/`cash` ledger for `repairCostCents` (15,000c for a lane). `applyInfrastructureConstruction` (1066–1152) is idempotent on `lastConstructWorkOrderId`, applies `CONSTRUCT_CONDITION_GAIN_PCT = 10` (111, 1095–1098), preserves/clears `failed` only when condition crosses `STRUCTURE_FAILED_CONDITION_PCT = 20`, and emits `INFRASTRUCTURE_CONSTRUCTED`. `applyStructureConstruction` (1540–1661) is the structure counterpart, idempotent on `lastConstructWorkOrderId`, restoring condition and resale. `clearLinkedStorageFailure` (975–1000) sets a linked asset to 100/`failed:false` without a second charge (storage-domain, not lane).
- **Scheduler / Night caller.** `createOperationWorkOrder` binds `construct` to a known asset id with `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` and ignores a caller-supplied gain (845–868); work-order costs post through the scheduler's `postWorkOrderCosts`. On completion, `crop-operations.ts#applyFieldOperationCompletion:1605–1613` handles `construct_structure` and returns state unchanged for `construct_infrastructure` — so the lane's +10 is applied when the agent claims the completed order via `repair_infrastructure_asset` (the documented Path B), not automatically at completion. This is an intentional two-step seam; the claim is idempotent and cannot double-charge.
- **Persisted state and invariants.** `conditionPct`, `failed`, `lastConstructWorkOrderId`, `lastConstructMachineId`; invariants require failure dates when `failed` and pair inspection dates (3021–3164).
- **Observation / alert.** Status enabling tool flips to `repair_infrastructure_asset` when failed (433–434); `INFRASTRUCTURE_CONSTRUCTED` notice announces the gain (1133–1146).
- **Ledger / NAV settlement.** Paid repair posts exactly one `repairs`/`cash` pair; NAV restores basis × 100 with no failure write-down. Construct path posts no new cash at claim time (the work order already paid). Rejected paths return the original state (no minted cash/condition).
- **Exact source symbols.** `repairInfrastructureAsset` (1003), `applyInfrastructureConstruction` (1066), `applyStructureConstruction` (1540), `clearLinkedStorageFailure` (975), `CONSTRUCT_CONDITION_GAIN_PCT` (111), `createOperationWorkOrder` (`registry-work-orders.ts:822`).
- **Evidence class.** source-verified.

## Entity-specific checks

- `repairInfrastructureAsset` sets condition 100 and `failed:false` — PASS (1017–1018).
- Idempotent guard: `if (existing.failed !== true && existing.conditionPct >= 100) return state` (1014) and the tool's `NO_REPAIR_NEEDED` (377–383) prevent a second charge — PASS.
- `clearLinkedStorageFailure` does the same for a linked storage asset — PASS (975–1000); out of lane scope but verified.
- `CONSTRUCT_CONDITION_GAIN_PCT = 10` and real work-order binding — PASS (111, 328–345).
- Failed job grants nothing: `order.status === 'complete'` and matching `effectData.assetId` are required (318–329); an unbound/incomplete order returns `PRECONDITION_FAILED`; a second claim returns `NO_CONSTRUCT_REMAINING` via idempotency — PASS.
- Note (not a finding): a `construct_infrastructure` work order does not self-apply its gain at completion; the agent must claim it through `repair_infrastructure_asset work_order_id=<id>`. Both the repair tool description and the sibling audit record this two-step path; `applyInfrastructureConstruction` has a live caller, so it is an implemented loop.

## Resolved since prior audit

- Confirmed current: construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `tools/registry/infrastructure.ts:316–345` and `tools/registry-work-orders.ts:843–868`.

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).
