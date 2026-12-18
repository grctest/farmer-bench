# Stage 5: Build, repair and condition restoration

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` registered once (order 59.93, `M/A/E`); `build_structure`/`construct` work-order path exposed elsewhere |
| Reachable | PASS | asset must exist; repair needs cash unless a completed bound construct work order is supplied |
| Executed | PASS | direct cash repair or idempotent construct restoration routes to engine writers |
| Effective | PASS | condition → 100, `failed:false`, notice stamps cleared; construct gain +10 with idempotency |
| Observable and recoverable | PASS | specific `NO_REPAIR_NEEDED`/`PRECONDITION_FAILED`/`INSUFFICIENT_CASH`/`NO_CONSTRUCT_REMAINING` codes with enabling tools |
| Settled and durable | PASS | one ledger posting for cash repair; construct repair posts no second cash charge; invariants hold |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action + exact schema.** `infrastructure.ts#infrastructureToolEntries` order 59.93 `name: 'repair_infrastructure_asset'`, `action: 'repair_infrastructure'`, `phase: 'M/A/E'`; provider keys include `assetId`/`asset_id`, `work_order_id`/`order_id` (`input-schema-fallbacks.json#tools.repair_infrastructure_asset`).
- **Handler.** `infrastructure.ts:307–412`: unknown asset → `UNKNOWN_ID`; with a work-order id it requires a `complete` order with `operation: 'construct'` and `effectData.kind === 'construct_infrastructure'` bound to that `assetId`, else `PRECONDITION_FAILED` with `start_work_order`; calls `#applyInfrastructureConstruction` and maps `!applied` to `NO_CONSTRUCT_REMAINING`. Without a work order: `NO_REPAIR_NEEDED` guard, cash check (`INSUFFICIENT_CASH`), then `repairInfrastructureAsset(state, assetId, state.clock)`.
- **Engine mutation.** `infrastructure-assets.ts#repairInfrastructureAsset` (1003–1060): restores `conditionPct:100`, `failed:false`, clears notice stamps, stamps inspection date and optional construct/machine ids, posts `repairs` debit / `cash` credit for `repairCostCents`, reapplies service derates. `#applyInfrastructureConstruction` (1066–1152): idempotent on `lastConstructWorkOrderId`, condition gain `CONSTRUCT_CONDITION_GAIN_PCT = 10` (111), keeps `failed` if restored condition remains ≤ `STRUCTURE_FAILED_CONDITION_PCT` (20), emits `INFRASTRUCTURE_CONSTRUCTED`, posts no cash. `#applyStructureConstruction` (1540–...) is the structure-side canonical write used for `barn`/`shed` construct work orders (`crop-operations.ts:1607`). `#clearLinkedStorageFailure` (975–1000) restores a linked bin/silo/flower-cooler asset to condition 100 / `failed:false` when its structure is repaired (`machinery-repair.ts:639`).
- **Scheduler/Night caller.** Construct work orders become `complete` through the scheduler (`scheduler/index.ts#runScheduler`, `recordCompletedWorkOrder`) with `effectData.kind: 'construct_infrastructure'` and `assetId` (post-remediation F-01/F-02/F-05 resolved — see verification.md).
- **Persisted state and invariants.** `lastConstructWorkOrderId` / `lastConstructMachineId` / cleared notice stamps on the asset, ledger posting and recomputed cash; `#assertInfrastructureState` validates the asset shape and failure dates.
- **Observation/alert.** `get_infrastructure_status` enables `repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue; Night `INFRASTRUCTURE_FAILED` notice carries the same hint.
- **Ledger/NAV settlement.** Direct repair posts exactly `repairCostCents` once; construct repair posts zero cash; NAV returns to full registration-cost basis on condition 100 with no failure write-down.

## Entity-specific checks

- A failed job grants no free condition: the handler refuses a non-complete or unbound work order and `#applyInfrastructureConstruction` refuses a duplicate work-order id or a fully restored asset.
- `CONSTRUCT_CONDITION_GAIN_PCT = 10` is the published gain; a failed generator at very low condition may remain failed after one construct job (still ≤ 20) — the tool reports the resulting `conditionPct`, so this is visible rather than hidden. Repeated jobs or a cash repair restore full service.
- A rejected repair returns `state` unchanged, mints no cash and no condition — source-verified at infrastructure.ts:330–343, 377–393.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
