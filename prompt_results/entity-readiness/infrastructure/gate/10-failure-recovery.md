# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost
housing/storage capacity, raised spoilage, storm damage at the cap and a
lien-blocked sale. Verify each rejection is specific and non-destructive and
leaves an actionable path; verify a rejected repair does not mint condition or
cash.

## Verdict

**Partially functional.** The gate-specific failures (overdue inspection,
failed asset, storm/flood damage at the cap, pasture block) are specific,
non-destructive and carry an actionable path. Crop-field blocking, housing /
storage capacity loss, raised spoilage and a lien-blocked gate sale simply do
not apply to a gate (documented). Rejected repairs are non-destructive and do
not mint condition or cash. The overdue clock (GATE-01), naive `daysUntilDue`
(GATE-04), re-inspect misreport (GATE-09) and the unnamed pasture block
(GATE-10) are the gaps.

## Failure-mode matrix

| Mode | Trigger | Rejection / effect | Actionable path | Non-destructive | Evidence class |
|---|---|---|---|---|---|
| Overdue inspection | day ≥ 140 without an inspection that year | `INFRASTRUCTURE_INSPECTION_DUE` notice; Night risk `min(0.9, ((100−c)/100)×0.2 + overdue×0.002)` | `inspect_infrastructure_asset` | yes (no cash loss until a failed draw) | source-verified |
| Inspection failure | seeded draw < risk | `INSPECTION_DEFECT`, `failed=true`, `conditionPct −15` (once) | `repair_infrastructure_asset` | yes (cash only on repair) | source-verified |
| Failed asset | Night roll or weather crossing ≤20 | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_GATE` notices; `failed` blocks pasture assignment; theft uplift 1.0 → 1.06 | `repair_infrastructure_asset` | yes | source-verified |
| Blocked crop field | not applicable to gate | `infrastructureBlocksField` returns false; scheduler does not pause | n/a (GATE-08) | n/a | source-verified |
| Blocked pasture | `assign_pasture` / `manage_pasture` / `lease_pasture` on a field with a failed gate (or unscoped) | `PASTURE_ASSET_FAILED` + `enablingTool: repair_infrastructure_asset` (no asset id/kind — GATE-10) | `repair_infrastructure_asset` | yes | source-verified |
| Lost housing capacity | n/a for gate | `barnCapacityLossHead` counts only barn assets/structures | n/a | n/a | source-verified |
| Raised spoilage | n/a for gate | `failedStorageSpoilageFactor` returns 1.0 for gate | n/a | n/a | source-verified |
| Storm damage at cap | event in `STRUCTURE_DAMAGE_EVENT_IDS` / `STORM_DAMAGE_EVENT_IDS` | condition −40 max, once per event; `failed` at ≤20; `STRUCTURE_STORM_DAMAGE` notice | `repair_infrastructure_asset` / `repair_structure` | yes | source-verified |
| Flood exposure | night of an active flood and open flood incident | condition −15 base (up to −25 with runoff bonus; GATE-16); `FLOOD_ASSET_DAMAGE` notice | `protect_flood_assets` before the night; `repair_infrastructure_asset` after | yes | source-verified |
| Lien-blocked sale | n/a for gate | `dispose_infrastructure_asset` refuses only a structure-linked asset (`PRECONDITION_FAILED`, `enablingTool: sell_structure`); no sale/auction path and no lien marker | `sell_structure` for linked assets | yes | source-verified |
| Repair of unknown asset | unknown `assetId` | `UNKNOWN_ID` | `get_infrastructure_status` | yes (no state/cash) | source-verified |
| Repair of healthy asset | `failed !== true && conditionPct >= 100` | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED` | n/a | yes | source-verified |
| Repair without cash | `cash < repairCostCents` | `INSUFFICIENT_CASH`, `enablingTool: borrow_operating_line`, `requiredCents` | borrow / accrue cash | yes | source-verified |
| Repair with bad work order | incomplete / non-construct / wrong-asset `work_order_id` | `PRECONDITION_FAILED` with reason and `enablingTool: start_work_order` | complete a bound `construct` order | yes | source-verified |
| Double construct apply | same `work_order_id` or same crop year | `PRECONDITION_FAILED` `NO_CONSTRUCT_REMAINING` | n/a | yes | source-verified |
| Rejected repair mints condition/cash | any refusal path | returns the input `state`; no ledger write | n/a | yes | source-verified |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `repair_infrastructure_asset`, `inspect_infrastructure_asset`, `dispose_infrastructure_asset`, `protect_flood_assets`, `start_work_order operation=construct` | source-verified |
| Exact schema | repair `{assetId, work_order_id?, order_id?}`; dispose `{assetId}`; protect `{assetId, payForSandbags?}`; closed schemas | source-verified |
| Availability predicate | phase `M/A/E`; no `available`/`prerequisite` | source-verified |
| Dispatcher | guard order: phase → schema → handler; `INSUFFICIENT_CASH`/`PRECONDITION_FAILED`/`UNKNOWN_ID`/`VALIDATION_ERROR` all returned with the original state | source-verified |
| Handler | `registry/infrastructure.ts` 319–433, 1249–1305; `registry-work-orders.ts` 851–915 | source-verified |
| Engine mutation | only on the accepted branch (`repairInfrastructureAsset`, `applyInfrastructureConstruction`) | source-verified |
| Scheduler/Night caller | `advanceInfrastructureNight` produces the overdue/failure states | source-verified |
| Persisted state & invariants | refusals leave state unchanged; `assertInfrastructureState` checks the invariants on the next validated tick | source-verified |
| Observation/alert | rejection codes name the enabling tool; `get_infrastructure_status` publishes `enablingTool` per asset | source-verified |
| Ledger/NAV settlement | `repairs`/`cash` only on an accepted repair; NAV follows condition/failed | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `inspectInfrastructureAsset`, `dispose_infrastructure_asset`, `protect_flood_assets` | source-verified |

## Notes

- The "lien-blocked sale" enumeration does not map to gate: gates have no sale
  or auction outlet; the only exit is `dispose_infrastructure_asset`, which
  posts no cash and cannot be lien-pledged.

