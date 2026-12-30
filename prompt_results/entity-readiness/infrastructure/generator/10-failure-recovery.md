# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost housing/storage capacity, raised
spoilage, storm damage at the cap and a lien-blocked sale. Verify each rejection is specific and
non-destructive and leaves an actionable path; verify a rejected repair does not mint condition or
cash.

## Failure-mode matrix

| Failure | Trigger / gate | Rejection or state effect | Specific / non-destructive | Recovery path | Evidence |
|---|---|---|---|---|---|
| Overdue inspection | `infrastructureOverdueDays` > 0 triggers due notice and raises Night/inspection risk | no hard rejection; `INFRASTRUCTURE_INSPECTION_DUE` notice | N/A | `inspect_infrastructure_asset` | source-verified |
| Failed generator | failed draw or weather drops condition ≤ 20 | `failed:true`, −15 loss; power seam returns 0; automation paused | state mutation, not rejection | `repair_infrastructure_asset` or construct work order | source-verified |
| Failed generator during outage (opt-in bucket) | repair handler mutates condition, stored `availabilityFactor` stays stale | dispatcher `assertStateInvariants` → `VALIDATION_ERROR / INVARIANT_VIOLATION` | rejection is non-destructive but blocks recovery | would be repair; currently rejected (F-GEN-02) | source-verified |
| Blocked field work | `infrastructureBlocksField` excludes generator | generator does not block field work (by design) | N/A | use the power gate | source-verified |
| Pasture assignment with failed generator | `validatePastureAssignment` → `failedInfrastructureKinds` | `PASTURE_ASSET_FAILED`, enabling `repair_infrastructure_asset` | specific; over-broad (F-GEN-12) | repair asset; clears state | source-verified |
| Lost housing capacity | `barnCapacityLossHead` for failed barn | 20 head per failed barn | specific; unrelated to generator | `repair_infrastructure_asset` | source-verified |
| Raised spoilage | `failedStorageSpoilageFactor` for bin/silo/cooler | +0.25 spoilage step | specific; unrelated to generator | `repair_structure` / repair asset | source-verified |
| Storm damage at cap | `applyStructureWeatherDamage` severity 1 | −40 condition max; possible failure | bounded, notice names repair tools | `repair_infrastructure_asset` | source-verified |
| Flood damage | `applyFloodAssetExposure` | −15 (−25 with runoff) max | bounded | `protect_flood_assets` / repair | source-verified |
| Lien-blocked sale | generator has no sale outlet | not applicable; `dispose_infrastructure_asset` is the only removal tool and checks linked structure only | N/A | dispose | source-verified |
| Repair when healthy | `repair_infrastructure_asset` precondition | `PRECONDITION_FAILED / NO_REPAIR_NEEDED` | specific, no state change | none needed | source-verified |
| Repair without cash | handler cash check | `INSUFFICIENT_CASH` with `borrow_operating_line` | specific, no cash or condition change | raise cash | source-verified |
| Construct with failed/uncompleted order | handler requires `status === 'complete'`, `operation === 'construct'`, bound `assetId` | `PRECONDITION_FAILED` | specific, no condition gain | complete a valid order | source-verified |
| Construct repeat | `lastConstructWorkOrderId` / `constructYearIndex` | `PRECONDITION_FAILED / NO_CONSTRUCT_REMAINING` | specific, no condition gain | new year / new order | source-verified |
| Registration failures | unknown kind/field, insufficient cash, cap, duplicate id | `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `INSUFFICIENT_CASH`, `RECORD_CAP_EXCEEDED` | non-destructive — failed path returns the original `state` | fix input / raise cash / free slot | source-verified |
| Disposal | `dispose_infrastructure_asset` | removes asset, no cash; leaves 20 kW / 100 L in `power` (F-GEN-04) | mutation is non-destructive but inconsistent | none to unwind capacity | source-verified |

## Repair rollback check

- `repair_infrastructure_asset` validates the asset and cash before calling
  `repairInfrastructureAsset`. The engine function throws only on unknown id. A failure test that
  used a random failing draw cannot apply a rejection after the cash entry because the cash entry
  is posted inside the same state replacement; no partial state is returned.
- `applyInfrastructureConstruction` is pure and returns the same state object when `applied:false`;
  no cash is posted.
- `repair_infrastructure_asset` with a work-order path does not check cash and always reports
  `costCents:0`; the work order itself is the real job. A failed/unfinished job cannot be passed.

## Recovery actionability

The actionable path for a failed generator is present in:
`get_infrastructure_status` (`enablingTool:'repair_infrastructure_asset'`),
`projectAssetWatch` (same), and the `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_FAILED_GENERATOR`
notices.

The actionable path is wrong in:
`runNightAutomations`' `POWER_UNAVAILABLE` notice (`enablingTool:'refuel_generator'`),
`get_power_status` (`enablingTool:'settle_power_export'`), and
`powerLoadSheddingPolicy` (enablingTools only `get_power_status`, `refuel_generator`). None of these
clear a failed generator (F-GEN-05).

## Status

**Partially functional.** Most rejections are specific, bounded and non-destructive; the opt-in
bucket parity rejection blocks repair during an outage (F-GEN-02), disposal leaks capacity
(F-GEN-04), and the power recovery hint is wrong (F-GEN-05).

**Evidence class:** `source-verified`. **Runtime probe:** none.
