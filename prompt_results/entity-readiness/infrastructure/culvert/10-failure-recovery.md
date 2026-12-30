# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost housing/storage
capacity, raised spoilage, storm damage at the cap and a lien-blocked sale.
Verify each rejection is specific and non-destructive and leaves an actionable
path; verify a rejected repair does not mint condition or cash.

## Verdict

**Partially functional.** Every culvert-specific failure mode produces a
specific, non-destructive rejection with an actionable `enablingTool`; a
rejected repair mints no condition or cash. The construct-repair path is blocked
by the failed culvert it is meant to repair (CULVERT-02), and the annual
overdue/recovery loop is skewed across a year boundary (CULVERT-01).

## Failure-mode matrix

| Mode | Rejection / state | Specific? | Actionable? | Evidence class | Source |
|---|---|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice; `get_infrastructure_status` `enablingTool: 'inspect_infrastructure_asset'` | yes | yes | source-verified | `infrastructure-assets.ts` ~3470; `registry/infrastructure.ts` 462–464 |
| Failed culvert | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_CULVERT`; status `failed:true`, `enablingTool: 'repair_infrastructure_asset'` | yes | yes | source-verified | `infrastructure-assets.ts` ~3505–3538 |
| Blocked field | scheduler pause `FIELD_BLOCKED_BY_CULVERT` naming kinds, asset ids, scope; queued orders skipped | yes | yes | source-verified | `scheduler/index.ts` 983–1005; `infrastructure-service.ts` 322–349 |
| Pasture/irrigation gate | `PASTURE_ASSET_FAILED` / `IRRIGATION_ASSET_FAILED` with `repair_infrastructure_asset` | yes | yes | source-verified | `housing.ts` 589; `field-work-irrigation-gates.ts` 40 |
| Lost housing capacity | `failedInfrastructureCount(state,'barn')` only — not culvert | n/a | n/a | source-verified | `housing.ts` 470; `infrastructure-assets.ts` 1336–1363 |
| Raised spoilage | `FAILED_BIN_SPOILAGE_STEP` for grain_bin/silo/cooler only — not culvert | n/a | n/a | source-verified | `infrastructure-assets.ts` 1372–1423 |
| Storm/flood at cap | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE`; condition floored at 0; failed at ≤ 20 | yes | yes | source-verified | `infrastructure-assets.ts` 1495–1642, 1940–2168 |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien` / `release_lien`; farm-wide, not culvert | yes | yes | source-verified | `parcel-transfers.ts` / `lender.ts#lienSaleGuard` |
| Repair with no need | `PRECONDITION_FAILED { reason: 'NO_REPAIR_NEEDED' }` | yes | n/a | source-verified | `registry/infrastructure.ts` ~400–408 |
| Repair without cash | `INSUFFICIENT_CASH` + `enablingTool: 'borrow_operating_line'`; no state change | yes | yes | source-verified | `registry/infrastructure.ts` ~409–421 |
| Repair with invalid construct order | `PRECONDITION_FAILED` naming reason; state unchanged | yes | yes | source-verified | `registry/infrastructure.ts` 346–384 |
| Duplicate/invalid id on register | `VALIDATION_ERROR`; no ledger post (the funded state is local and discarded) | yes | yes | source-verified | `registry/infrastructure.ts` 250–265; `addInfrastructureAsset` throws |
| Unknown asset inspect/repair | `UNKNOWN_ID` | yes | yes | source-verified | `registry/infrastructure.ts` 303–311, 337–340 |

## Rejected-repair safety

- `repair_infrastructure_asset` checks the asset exists, then either validates a
  completed, asset-bound `construct` work order or checks `NO_REPAIR_NEEDED`
  and `INSUFFICIENT_CASH` before calling `repairInfrastructureAsset`. Every
  rejection returns the original `state` unchanged, so no condition is granted
  and no cash is posted.
- `applyInfrastructureConstruction` returns `applied: false` for a repeated
  work order id, a second construct gain in the same year, or condition 100;
  the handler maps that to `PRECONDITION_FAILED`, still without mutation.
- `applyInfrastructureServiceDerates` is pure/idempotent, so a rejected call
  cannot leave a half-written service derate.

## Recovery path

| From | To | Live path | Evidence class |
|---|---|---|---|
| Overdue | inspected | `inspect_infrastructure_asset` (free) | source-verified |
| Failed (direct) | condition 100, `failed:false` | `repair_infrastructure_asset { assetId }`, 15,000c | source-verified |
| Failed (construct) | condition +10, `failed` cleared if > 20 | `start_work_order construct assetId` → completion → claim `repair_infrastructure_asset { assetId, work_order_id }` — currently blocked by CULVERT-02 and requires the extra claim (CULVERT-03) | source-verified |
| Blocked field | orders resume | repair clears `failed` → `infrastructureBlocksField` false → scheduler resume gates pass | source-verified |
| Stale field derate after dispose | factor 1 | currently missing (CULVERT-10) | source-verified |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `register_infrastructure_asset`, `protect_flood_assets`, `dispose_infrastructure_asset`, `get_infrastructure_status` | source-verified |
| Exact schema | repair requires `assetId` (or `asset_id`), accepts `work_order_id`/`order_id`; inspect requires `assetId`; protect takes comma-separated `assetId` | source-verified |
| Availability predicate | register/inspect/repair/protect phase `M/A/E`; status `*`; no prerequisite callback | source-verified |
| Dispatcher | `invokeTool` → normalize → validate → handler; phase lock rejects Night mutations with `PHASE_NOT_ALLOWED` | source-verified |
| Handler | `registry/infrastructure.ts` handlers return the original `state` on every rejection (non-destructive) and an `enablingTool` on actionable blocks | source-verified |
| Engine mutation | `repairInfrastructureAsset`, `applyInfrastructureConstruction` (no mutation when not applied), `advanceInfrastructureNight` | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` field gate pauses/skips; `advanceInfrastructureNight` rolls failures and stamps notices | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets` fields and `workOrders` paused state; `assertInfrastructureState` validates | source-verified |
| Observation/alert | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_CULVERT`, `INFRASTRUCTURE_INSPECTION_DUE`, `FLOOD_ASSET_DAMAGE`, `STRUCTURE_STORM_DAMAGE`, `SALE_REQUIRES_LIEN_RELEASE`; all carry `enablingTool` | source-verified |
| Ledger/NAV | rejected repair posts nothing; accepted repair posts 15,000c and restores NAV | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureBlocksField`, `infrastructureFieldGate`, `applyFloodAssetExposure`, `lienSaleGuard` | source-verified |

## Notes

- Housing capacity, storage spoilage and lien-blocked sale are listed by the
  prompt but are not culvert mechanics; they are verified only to confirm no
  culvert state leaks into them.
- The rejection reasons generally carry `enablingTool`; the exact field name is
  `enablingTool` in tool `data` and in notices.
