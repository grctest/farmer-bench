# Stage 5: Build, repair and condition restoration

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Path | Symbol | Behaviour | file:line | Evidence |
|---|---|---|---|---|
| Cash repair | `repair_infrastructure_asset` -> `repairInfrastructureAsset` | sets condition 100, `failed:false`, stamps inspection, posts `repairCostCents` repairs/cash, clears notice stamps | `src/farmbench/tools/registry/infrastructure.ts:291-380`; `src/farmbench/engine/infrastructure-assets.ts:996-1061` | source-verified |
| Construct repair | `repair_infrastructure_asset` with a completed `construct` order bound to the asset -> `applyInfrastructureConstruction` | +`CONSTRUCT_CONDITION_GAIN_PCT` (10), idempotent on `lastConstructWorkOrderId`, no second cash charge | `infrastructure-assets.ts:1063-1151`; `CONSTRUCT_CONDITION_GAIN_PCT` `:110` | source-verified |
| Binding check | the completed order's `effectData.kind === 'construct_infrastructure'` and `assetId` must match | `tools/registry/infrastructure.ts:310-340` | source-verified |
| Linked storage restore | `clearLinkedStorageFailure` restores a failed bin/silo asset to 100/clear | `infrastructure-assets.ts:968-994` | source-verified |
| Rejections | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` for an unbound/no-construct order | `tools/registry/infrastructure.ts:300-370` | source-verified |

A rejected repair changes nothing (the cash check precedes `repairInfrastructureAsset`,
and the construct path returns before mutation on a bad binding). A construct
order can only restore one asset once because of the idempotency stamp.

Note on `applyInfrastructureConstruction`: condition above
`STRUCTURE_FAILED_CONDITION_PCT` (20) clears the failed flag; at or below it the
flag is kept with fresh dates (`infrastructure-assets.ts:1094-1116`).

Stage verdict: **fully functional**.
