# Stage 10: Failure modes and recovery

**Stage verdict: Fully functional (source-verified).** Every applicable lane rejection is specific, non-destructive and leaves an actionable path; a rejected repair mints neither condition nor cash. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Enumerate the failure modes: overdue inspection, failed asset, blocked field, lost drainage service, storm damage at cap, and (where applicable) a lien-blocked asset sale.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Specific codes on `register`/`inspect`/`repair`/`protect_flood_assets`/scheduler gates. |
| Reachable | PASS | Each guard is hit by a distinguishable caller input/state. |
| Executed | PASS | Guards return before mutation; original state preserved on rejection. |
| Effective | PASS | Failed paths leave no partial state; recovery paths restore service. |
| Observable and recoverable | PASS | Every rejection carries a `reason` and often `enablingTool`/`enablingArgs`. |
| Settled and durable | PASS | Ledger/cash unchanged on rejection; once-key/duplicate guards prevent repeats. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run executed. |

## Complete trace and failure-mode table

| Failure mode | Rejection / state change | Recovery path | Source | Class |
|---|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice, `enablingTool: inspect_infrastructure_asset`; `get_infrastructure_status` `overdueDays>0` → inspect hint | `inspect_infrastructure_asset` (free) | `infrastructure-assets.ts:3281–3302`, `registry/infrastructure.ts:435–437` | source-verified |
| Failed lane | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_LANE` notices with `failedAssetIds`, `repair_infrastructure_asset`; `failed:true` | Paid repair or bound construct claim | `infrastructure-assets.ts:3296–3317`, `registry/infrastructure.ts:377–412` | source-verified |
| Blocked field | `FIELD_BLOCKED_BY_LANE` with failed ids/kinds/scope, `enablingTool: repair_infrastructure_asset`; order paused, not cancelled | Repair clears `failed`; `resume_work_order` | `infrastructure-service.ts:302–327`, `scheduler/index.ts:964–995` | source-verified |
| Lost drainage service | `field.drainage.assetServiceFactor` → 0.75 floor for failed lane (tile-drained fields) | Repair restores factor 1 | `infrastructure-service.ts:150,177–186`, `tile-drainage.ts:194` | source-verified |
| Storm damage at cap | Condition −40 max; `STRUCTURE_STORM_DAMAGE` notice; `failedAssetStamp` at ≤20 | `repair_infrastructure_asset`; `protect_flood_assets` for flood | `infrastructure-assets.ts:1325–1410,1438–1440` | source-verified |
| Flood exposure | Condition −15 (−25 with runoff); `FLOOD_ASSET_DAMAGE` notice with `protect_flood_assets` | Sandbag before the night; repair after | `infrastructure-assets.ts:1753–1764,1941–1942` | source-verified |
| Lien-blocked sale | **Not applicable to a lane** — no `sell_infrastructure_asset` / deregistration tool exists; `lienSaleGuard` is used by structure/machinery/land/lot sale tools only | N/A (no sale path) | `tools/registry/*.ts` (no infrastructure sale entry) | source-verified |

- **Non-destructive rejections.** `register_infrastructure_asset`: `UNKNOWN_FIELD`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_CASH`, `VALIDATION_ERROR` all return the original `state` (registry 156–194, 248–254); the failed registration's ledger post is discarded with the uncommitted state. `repair_infrastructure_asset`: `UNKNOWN_ID`, `PRECONDITION_FAILED` (unbound/incomplete/no-remaining construct), `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH` return original state (313–393). No rejected repair calls `repairInfrastructureAsset` or `applyInfrastructureConstruction`, so no condition or cash is minted.
- **Idempotency.** `repairInfrastructureAsset` returns unchanged when not failed and condition ≥100 (1014); `applyInfrastructureConstruction` returns `applied:false` when `lastConstructWorkOrderId` matches or condition ≥100 (1083–1094); storm/flood damage stamps prevent a second charge per event (1380, 1881).
- **Clear on repair.** `repairInfrastructureAsset` sets `failed:false` and clears both notice stamps via `withoutNoticeStamps` (295–306, 1015–1025), so a later failure in the same year notifies again.

## Entity-specific checks

- Overdue, failed, blocked, lost-service, storm, flood and recovery paths are all specific and leave an actionable path — PASS.
- A rejected repair does not mint condition or cash — PASS.
- Lien-blocked sale is out of scope because a registered lane has no sale outlet; this is recorded, not ranked.

## Resolved since prior audit

- Confirmed current: failed-asset notices carry kind-specific codes and ids (`infrastructureFailureCode`, `infrastructure-assets.ts:3296–3317`); repair clears notice stamps (`withoutNoticeStamps`).

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).
