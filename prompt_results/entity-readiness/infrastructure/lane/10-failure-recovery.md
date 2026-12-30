# 10 — Failure modes and recovery

## Scope

Enumerate each lane-related failure and confirm the rejection is specific, non-destructive, leaves an actionable path, and that rejected repairs mint nothing.

## Failure matrix

| Failure | Trigger | Specific code / message | Non-destructive | Actionable path | Status | Evidence |
|---|---|---|---|---|---|---|
| Overdue inspection | day ≥ 150 without an inspection this year | `INFRASTRUCTURE_INSPECTION_DUE` notice; status `overdueDays > 0`, `enablingTool: inspect_infrastructure_asset`; Night failure risk applies | yes | `inspect_infrastructure_asset` | **pass** (clock arithmetic wrong — LANE-01) | source-verified |
| Failed asset | inspection/Night/weather | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_LANE`; status `failed:true` | yes | `repair_infrastructure_asset` | **pass** | source-verified |
| Blocked field | per-order dispatch | pause reason `field blocked by lane asset(s) <id> (field\|unscoped)`, code `FIELD_BLOCKED_BY_LANE`, `enablingTool: repair_infrastructure_asset`; `get_infrastructure_status` `blockingCode`; pasture `PASTURE_ASSET_FAILED` | yes — order stays queued, no state lost | repair lane | **pass** | source-verified |
| Lost housing capacity | failed `barn` asset or structure `barn` ≤ 20 | `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` via `barnCapacityLossHead` | yes | repair barn | **pass** (not lane-specific) | source-verified |
| Raised spoilage | failed linked `grain_bin`/`silo`/`flower_cooler` | `failedStorageSpoilageFactor` → 1.25 step, cap 2 | yes | repair/replace | **pass** (not lane) | source-verified |
| Storm at cap | event severity 1 | `round(min(40, 1×40)) = 40` condition loss; failure promoted at ≤ 20 | yes | repair | **pass** | source-verified |
| Flood at cap | flood severity 1 | 15 (+10 runoff) condition loss; protection via `protect_flood_assets` | yes | repair/protect | **pass** | source-verified |
| Rejected repair — cash | `repair_infrastructure_asset` with `cashCents < repairCostCents` | `INSUFFICIENT_CASH` with `requiredCents` and `enablingTool: borrow_operating_line` | no state change | borrow / earn | **pass** | source-verified |
| Rejected repair — nothing to do | healthy, condition 100 | `PRECONDITION_FAILED`, `NO_REPAIR_NEEDED` | no state change, no charge | — | **pass** | source-verified |
| Rejected construct claim | missing/unbound/incomplete work order | `PRECONDITION_FAILED` (`no completed construct work order` / `not bound to this asset`), `enablingTool: start_work_order` | no state change | run a construct order | **pass** | source-verified |
| Construct order blocked | construct order on the failed lane's field | pause (same gate as any order) | yes — but deadlocks the construct path | direct paid repair only | **FAIL** — LANE-04 | source-verified |
| Construct completion | completed `construct_infrastructure` order | completes with no state change | yes but silently wasted | must also call repair with `work_order_id` (unhinted) | **FAIL** — LANE-03 | source-verified |
| Re-inspect failed | `inspect_infrastructure_asset` on failed lane | returns `OK`/`failed:false` | state stays failed | agent may think it is fine | **FAIL** — LANE-07 | source-verified |
| Lien-blocked sale | parcel sale with outstanding lien | `SALE_REQUIRES_LIEN_RELEASE`, names `pay_off_lien` then `release_lien` | no sale | pay off / release | **pass** (generic land path, out of lane scope) | source-verified |
| Duplicate asset id | register same id twice | `VALIDATION_ERROR` from `addInfrastructureAsset` (inside try/catch) | no second asset/cash | choose another id | **pass** | source-verified |
| Inventory full | 100 assets | `RECORD_CAP_EXCEEDED` + `enablingTool: get_infrastructure_status` | no cash charge | dispose an asset | **pass** | source-verified |

## Trace

1. Rejections happen before mutation in every handler branch: field-id check, inventory cap, cash check, asset-exists check, `NO_REPAIR_NEEDED`, and the construct-claim validation.
2. Repairs only post cash inside `repairInfrastructureAsset` after the guard; a failed `construct` claim never reaches `applyInfrastructureConstruction`.
3. `inspect_infrastructure_asset` on a failed asset is the one inconsistent path (LANE-07): `data.failed` reflects the new roll rather than the persisted flag.
4. The construct repair loop fails through two independent blockers (LANE-03 completion inert, LANE-04 order paused by the failed lane).
5. `dispose_infrastructure_asset` refuses a structure-linked asset with `PRECONDITION_FAILED` + `enablingTool: sell_structure` (no cash), and removes unlinked assets without posting cash (LANE-10 stale derate).

## Verdict

- **Partially functional** — most rejections are specific and non-destructive, but the construct loop and the re-inspect path give wrong signals and the only practical repair is the paid direct call.
- Evidence class: `source-verified`; `runtime-probed`: none.
