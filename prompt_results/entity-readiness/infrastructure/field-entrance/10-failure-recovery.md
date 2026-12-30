# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost housing/storage
capacity, raised spoilage, storm damage at the cap and a lien-blocked sale.
Verify each rejection is specific and non-destructive and leaves an actionable
path; verify a rejected repair does not mint condition or cash.

## Verdict

**Partially functional.** Each field_entrance failure path returns a specific
code or a structured observation and leaves the state untouched on rejection;
non-destructive refusals (`NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `UNKNOWN_ID`,
`PRECONDITION_FAILED`, `VALIDATION_ERROR`) do not mint condition or cash. The
recovery loop has holes: a construct order for the failed entrance is blocked by
the entrance itself (FE-02), a queued order on a blocked field is silently
skipped (FE-07), construct completion does not immediately restore (FE-03), and
the overdue clock makes a healthy entrance fail spuriously on its next annual
cycle (FE-01). Housing, storage spoilage and lien-sale paths are unrelated to
this asset kind and are correctly unaffected.

## Evidence matrix

| Failure mode | Specific rejection / state | Recovery path | Result | Evidence class | Source |
|---|---|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice + status `enablingTool: 'inspect_infrastructure_asset'` | `inspect_infrastructure_asset` | pass (clock bug FE-01) | source-verified | `advanceInfrastructureNight` 3440–3515; `get_infrastructure_status` 446–500 |
| Failed asset | status `failed: true`, `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE`, asset watch `blocked` | `repair_infrastructure_asset` or construct claim | pass | source-verified | 3460–3515; `infrastructureFieldGate` |
| Blocked field (active order) | paused `paused_weather`, reason `field blocked by field_entrance asset(s) … (field)`; `FIELD_BLOCKED_BY_FIELD_ENTRANCE` notice with `enablingTool` | repair → resume / auto-resume | pass | source-verified | `scheduler/index.ts` 982–1005, 1835, 1913 |
| Blocked field (queued order) | silently skipped (`continue`) | repair → dispatch scan | **fail (FE-07)** | source-verified | `scheduler/index.ts` 1240–1270 |
| Blocked field (pasture) | `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset` | repair | pass | source-verified | `housing.ts#validatePastureAssignment` 589–596 |
| Lost housing capacity | not applicable to this kind; `failedInfrastructureCount('barn')`/`barnCapacityLossHead` only | — | n/a | source-verified | `infrastructure-assets.ts` 1336–1363; `tools/registry/housing.ts` 470 |
| Raised spoilage | not applicable to this kind; `failedStorageSpoilageFactor` requires `grain_bin`/`silo`/`flower_cooler` | — | n/a | source-verified | `infrastructure-assets.ts` 1387–1423 |
| Storm damage at cap | condition loss ≤ 40 per event; storm notice; `failed` when there | repair / construct | pass (notice cents FE-13) | source-verified | `applyStructureWeatherDamage`; `STRUCTURE_STORM_DAMAGE` |
| Flood damage | condition loss ≤ 15 base (+ ≤ 10 runoff); `FLOOD_ASSET_DAMAGE` | `protect_flood_assets` before, repair after | pass (cap drift FE-16) | source-verified | `applyFloodAssetExposure`; `protect_flood_assets` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` `pay_off_lien` / `release_lien` | payoff + release | unrelated to this asset | source-verified | `lat.md/land-water.md`; `parcel-transfers.ts` |
| Direct repair | `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `UNKNOWN_ID`, `PRECONDITION_FAILED` all return original state | `borrow_operating_line` or a valid repair | pass | source-verified | `registry/infrastructure.ts` 319–444 |
| Construct claim | `PRECONDITION_FAILED` with `enablingTool: 'start_work_order'`; `NO_CONSTRUCT_REMAINING`; no state change on refusal | start a real construct order, then claim | pass | source-verified | 356–390 |
| Repair rejection mint check | handler checks cash/needed/order before any mutation; engine verifies `existing.failed`/condition before posting | — | pass | source-verified | `repairInfrastructureAsset` 1175–1238 |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tools | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `register_infrastructure_asset`, `dispose_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets`, `start_work_order`, `resume_work_order` | source-verified |
| Engine | `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `advanceInfrastructureNight`, `infrastructureBlocksField`, `infrastructureFieldGate`, `applyStructureWeatherDamage`, `applyFloodAssetExposure` | source-verified |
| Scheduler | active pause / queued skip / auto-resume gates at 982–1005, 1265, 1835, 1913 | source-verified |
| Observation | notices with `enablingTool`; asset watch `enablingTool` and `pausedWorkOrderIds`; `get_infrastructure_status` gate | source-verified |
| Ledger/NAV | rejections return `state`; accepted repair posts once; failure writes down NAV once | source-verified |
| Exact source symbols | all of the above | source-verified |

## Notes

- Non-destructive refusal means the returned state is the incoming object
  (unchanged) and no ledger entry is posted; the handler returns `state`, not a
  cloned mutation, on every refusal branch.
- The "lost housing/storage capacity, raised spoilage and lien-blocked sale"
  modes named in the prompt belong to other infrastructure kinds (barn,
  grain_bin/silo/flower_cooler) or land sales; a `field_entrance` does not enter
  those paths and the audit does not credit it with them.
- The only money-relevant failure for a field_entrance is the NAV write-down
  and the 15,000c repair cost; there is no per-day fine or lien effect.

## Evidence class

`source-verified`. No runtime probe was run.
