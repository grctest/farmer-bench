# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost housing/storage
capacity, raised spoilage, storm damage at the cap and a lien-blocked sale.
Verify each rejection is specific and non-destructive and leaves an actionable
path; verify a rejected repair does not mint condition or cash.

## Verdict

**Partially functional.** Every fence-relevant rejection is non-destructive and
returns a structured code with an enabling tool; no rejected repair mints
condition or cash. Specificity is uneven: the direct repair and due/failure
notices name the asset and tool, while the pasture block (`PASTURE_ASSET_FAILED`)
names only the tool and the status/observation surfaces disagree on the due
countdown. Housing/storage/spoilage are not fence consequences in this codebase
and were checked to confirm they are not mis-attributed to a fence.

## Evidence matrix

| Failure mode | Behaviour | Specific? | Evidence class | Source |
|---|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice with `enablingTool: inspect_infrastructure_asset`; status `overdueDays > 0` | yes, but countdown is wrong across a year (FENCE-01/08) | source-verified | `infrastructure-assets.ts` 3420–3450; `registry/infrastructure.ts` 446–501 |
| Failed asset | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_FENCE` notices with `failedAssetIds` and `repair_infrastructure_asset`; status `serviceAvailable:false` | yes | source-verified | `infrastructure-assets.ts` 3450–3530 |
| Failed repair (cash) | `INSUFFICIENT_CASH` + `borrow_operating_line` before any mutation | yes | source-verified | `registry/infrastructure.ts` 419–430 |
| Failed repair (no need) | `PRECONDITION_FAILED { reason:'NO_REPAIR_NEEDED' }` | yes | source-verified | `registry/infrastructure.ts` 411–418 |
| Failed construct claim | `PRECONDITION_FAILED` with reason `no completed construct work order` / `not bound to this asset` / `NO_CONSTRUCT_REMAINING`; cash 0 | yes | source-verified | `registry/infrastructure.ts` 344–410 |
| Blocked pasture | `PASTURE_ASSET_FAILED` + `repair_infrastructure_asset`; no failed id/kind | partial (FENCE-09) | source-verified | `housing.ts` 572–597 |
| Lost housing capacity | driven only by barn structures/assets (`FAILED_BARN_CAPACITY_LOSS_HEAD`), never by a fence | n/a | source-verified | `infrastructure-assets.ts` 1346–1363; `registry/housing.ts` 470 |
| Raised spoilage | driven only by failed `grain_bin`/`silo`/`flower_cooler`, never by a fence | n/a | source-verified | `infrastructure-assets.ts` 1374–1423 |
| Storm at cap | 40-point cap (`MAX_STORM_STRUCTURE_DAMAGE_PCT`); one charge per event id | yes; but every fence is targeted | source-verified | `infrastructure-assets.ts` 1510–1516, 1550–1600 |
| Flood at cap | 15-point default cap, up to 25 with runoff; protection clears exposure | partial (FENCE-10) | source-verified | `infrastructure-assets.ts` 1940–2168 |
| Lien-blocked sale | `sell_structure` returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`; a fence asset itself has no sale path (only `dispose_infrastructure_asset`, zero cash, no lien check) | yes | source-verified | `registry/structures.ts` 256–272; `registry/infrastructure.ts` 1249–1307 |
| Rejected repair mints nothing | every refusal returns the original `state` before the engine write | yes | source-verified | `registry/infrastructure.ts` 319–440 |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset`, `inspect_infrastructure_asset`, `get_infrastructure_status`, `manage_pasture`/`lease_pasture`/`assign_pasture`, `protect_flood_assets`, `dispose_infrastructure_asset`, `sell_structure` | source-verified |
| Exact schema | see stage 5 / 7 / 8; repair requires `assetId`, optional `work_order_id`; protect `assetId` (comma list) + `payForSandbags`; dispose `assetId` | source-verified |
| Availability predicate | phase `M/A/E` (repair/inspect/protect/dispose) or `*` (status); no prerequisite; pasture tools need the relevant field | source-verified |
| Dispatcher | structured domain rejections; a repeated failing call is locked after 3 attempts per phase (`invokeToolCore`), which is the only cross-attempt penalty | source-verified |
| Handler | `registry/infrastructure.ts` 273–440, 925–1034, 1249–1307 | source-verified |
| Engine mutation | only on success; failure paths return `state` unchanged | source-verified |
| Scheduler/Night caller | `advanceInfrastructureNight` can create a failure the agent must recover from; no auto-repair | source-verified |
| Persisted state & invariants | failures persist and are invariant-checked; repair clears `failed` and inspection stamps | source-verified |
| Observation/alert | notices carry `enablingTool`; `assetWatch` reports `serviceState`/`enablingTool` | source-verified |
| Ledger/NAV settlement | success posts cash; failures post nothing; NAV remains written down until repair | source-verified |
| Exact source symbols | `infrastructureFieldGate`, `failedInfrastructureKinds`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `lienSaleGuard` | source-verified |

## Notes

- `dispose_infrastructure_asset` retires a fence for zero cash and does not run
  `applyInfrastructureServiceDerates`, leaving any persisted field derate
  stale. Because no reader consumes `field.infrastructureServiceFactor` today
  (FENCE-07) the stale value is invisible; see FENCE-12.
- A `construct` claim in a second crop year is allowed again, so an asset can
  be restored by +10 per year — but the opening fleet cannot run construct
  (FENCE-06).
