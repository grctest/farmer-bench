# Stage 5: Build, repair and condition restoration

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` registered once, phase `M/A/E`; description documents both cash and completed-construct paths. |
| Reachable | PASS | `get_work_orders` exposes the completed construct order id; the handler accepts `work_order_id|order_id` (common schema keys include `order_id`/`orderId`). |
| Executed | PASS | Handler validates the completed construct order binding, then calls `applyInfrastructureConstruction`; otherwise cash path calls `repairInfrastructureAsset`. |
| Effective | PASS | Cash repair restores condition to 100 and clears `failed`; construct path adds the published 10 points, idempotently, with a notice. |
| Observable and recoverable | PASS | `INSUFFICIENT_CASH`, `NO_REPAIR_NEEDED`, `NO_CONSTRUCT_REMAINING`, `PRECONDITION_FAILED` with enabling tools; success returns cost/gain. |
| Settled and durable | PASS | Cash repair posts one balanced `repairs`/`cash` entry; construct path posts no second cash charge; stamps and condition persisted. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `repair_infrastructure_asset` = `{ domain:'operations', action:'repair_infrastructure', phase:'M/A/E' }` at `registry/infrastructure.ts:301-307`; required `assetId|asset_id` (`tools/registry.ts:585`); generated keys `assetId, asset_id, kind` plus common keys that include `order_id`/`orderId` (`input-schema-fallbacks.ts:186,1199-1268`). Optional work-order id aliases are read by `stringArgAny(input,'work_order_id','order_id')` (`registry/infrastructure.ts:316`).
- **Registration & availability predicate.** Single entry at order 59.93; M/A/E phase; provider-visible; no state prerequisite.
- **Handler.** `registry/infrastructure.ts:307-412`:
  - With a work-order id: requires `order.status === 'complete'`, `order.operation === 'construct'`, `effectData.kind === 'construct_infrastructure'` and `effectData.assetId === assetId`; otherwise `PRECONDITION_FAILED` with enabling tool `start_work_order` (316-344). Calls `applyInfrastructureConstruction` (345-353); a no-op returns `NO_CONSTRUCT_REMAINING` (354-364); success returns `constructed:true`, `costCents:0` (365-375).
  - Without a work-order id: refuses `NO_REPAIR_NEEDED` when not failed and condition 100 (377-383), refuses `INSUFFICIENT_CASH` (384-393), then calls `repairInfrastructureAsset` (395-404).
- **Engine mutation.** `repairInfrastructureAsset` (`infrastructure-assets.ts:1003-1060`) sets `conditionPct:100` and `failed:false`, clears both notice stamps (`withoutNoticeStamps`, 1016), stamps inspection day/year, optionally stamps `lastConstructWorkOrderId`/`lastConstructMachineId`, posts one ledger entry when `repairCostCents > 0` (1028-1047), and re-derives service derates. Early-return when `failed !== true && conditionPct >= 100` (1014) makes a second cash repair a no-op.
  `applyInfrastructureConstruction` (`infrastructure-assets.ts:1066-1152`) is idempotent on `lastConstructWorkOrderId === workOrderId` and on `conditionPct >= 100` (1083-1094), adds `CONSTRUCT_CONDITION_GAIN_PCT = 10` (1095-1098), keeps a failed stamp only while condition stays at or below `STRUCTURE_FAILED_CONDITION_PCT` (1099-1125), emits `INFRASTRUCTURE_CONSTRUCTED` (1133-1146), and posts no cash.
  `clearLinkedStorageFailure` (`infrastructure-assets.ts:975-1000`) sets a linked bin/silo/cooler asset to condition 100 / `failed:false` when `repair_structure` has already settled cash (`machinery-repair.ts:639`).
  `applyStructureConstruction` (`infrastructure-assets.ts:1540-1661`) is the structure-side analogue: idempotent on `lastConstructWorkOrderId` (1571), restores condition/resale from a real `construct_structure` work order completed through `applyFieldOperationCompletion` (`crop-operations.ts:1605-1613`).
- **Scheduler/Night caller.** Construct work orders are created by `createOperationWorkOrder` with `kind:'construct_infrastructure'` and `assetId` (`registry-work-orders.ts:843-868`), bound to `machine_operator` capacity (`scheduler/index.ts:267`), costed through `postWorkOrderCosts` (`scheduler/index.ts:2127-2204`) and completed by the scheduler; a `failed` order never reaches the repair handler's `status === 'complete'` gate.
- **Persisted state & invariants.** `lastConstructWorkOrderId`, `lastConstructMachineId`, `conditionPct`, `failed*`; invariants validate paired inspection/failure dates and condition bounds (`infrastructure-assets.ts:3021-3090`).
- **Observation/alert.** `INFRASTRUCTURE_CONSTRUCTED` notice; `get_infrastructure_status` shows restored condition and cleared failure; observation notices resolve enabling tools.
- **Ledger/NAV settlement.** One `repairs debit / cash credit` at the published `repairCostCents` (set at registration to `max(1, round(costCents*0.15))`, `registry/infrastructure.ts:227`); NAV returns to the full-condition basis once restored (`scoring-nav-helpers.ts:27-40`).
- **Exact source symbols.** `repairInfrastructureAsset` (`infrastructure-assets.ts:1003`); `applyInfrastructureConstruction` (`infrastructure-assets.ts:1066`); `applyStructureConstruction` (`infrastructure-assets.ts:1540`); `clearLinkedStorageFailure` (`infrastructure-assets.ts:975`); `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:111`); `createOperationWorkOrder` (`registry-work-orders.ts:822`).

## Entity-specific checks

- Cash repair sets condition 100 / `failed:false` — PASS (1017-1018).
- `clearLinkedStorageFailure` does the same for a linked storage asset — PASS (975-1000); not a field_entrance path but verified as specified.
- `CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyInfrastructureConstruction` restore condition from a completed, asset-bound `construct_infrastructure` work order — PASS (registry handler 316-375; engine 1066-1152).
- A failed job cannot grant condition: handler requires `status === 'complete'` (registry/infrastructure.ts:318-330) — PASS.
- Duplicate/idempotent construct application is refused by `lastConstructWorkOrderId` — PASS (1083-1094).
- No second cash charge on the construct path — PASS (`costCents:0`, no `postLedgerEntry` in `applyInfrastructureConstruction`).
- Note (not a finding): a completed `construct_infrastructure` work order does not auto-apply condition in `applyFieldOperationCompletion`, which handles only `construct_structure` (`crop-operations.ts:1605-1606`); the gain is applied when the agent calls `repair_infrastructure_asset` with the completed order id, which the tool description documents.

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- Construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `registry/infrastructure.ts` — verified at `registry-work-orders.ts:864-868` and `registry/infrastructure.ts:327-330` (source-verified).

Back to the [pack index](README.md).
