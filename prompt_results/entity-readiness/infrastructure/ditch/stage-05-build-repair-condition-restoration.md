# Stage 05 — Build, repair and condition restoration — ditch

Gate classification: **Partially functional (direct repair live; construct route unreachable for this asset)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: `repairInfrastructureAsset` sets condition 100 and failed false | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset:510-561` |
| source-verified: `clearLinkedStorageFailure` restores a linked asset | `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure:483-508` |
| source-verified: `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:46` |
| source-verified: `applyStructureConstruction` is idempotent on `lastConstructWorkOrderId` but acts on `state.structures` | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction:813-934` |
| source-verified: construct completion only forwards `construct_structure` structureId | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1211-1219` |
| source-verified: repair tool has no NO_REPAIR_NEEDED guard | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries:230-265` |

## Full implementation trace

Public tool/action: `repair_infrastructure_asset` / `repair_infrastructure` (phase `M/A/E`); `repair_structure` and a `construct` work order are the advertised alternative.
Schema/registration: one repair tool entry (infrastructure.ts:224-265); fallback schema admits `assetId`. Dispatcher validation and idempotency apply (dispatcher.ts:805-875,1191-1201,1407-1411).
Handler -> engine mutation: handler checks existence and cash (`INSUFFICIENT_CASH`), then `repairInfrastructureAsset` writes `conditionPct=100`, `failed=false`, fresh inspection stamps, posts a `repairs` debit / `cash` credit and recomputes cash (infrastructure-assets.ts:519-560). A failed job/zero cash is rejected before mutation; no free condition is granted (source-verified).
Work orders: `applyStructureConstruction` is reached only through `crop-operations.ts#applyFieldOperationCompletion` with `effectData.kind === 'construct_structure'` and a `structureId` that must exist in `state.structures`; registering `ditch` creates no such row, so a construct work order cannot restore this asset (finding F-01). Its asset-clearing branch (:883-902) also requires an asset id equal to/containing the structure id.
Observation/ledger: tool data reports `repaired: true` and `costCents`; no second authority posts the repair.
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (ditch, due day 90)

NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
