# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost housing/storage
capacity, raised spoilage, storm damage at the cap and a lien-blocked sale.
Verify each rejection is specific and non-destructive and leaves an actionable
path; verify a rejected repair does not mint condition or cash.

## Verdict

**Partially functional.** Every enumerated rejection is specific and returns
the original state; a rejected repair does not mint condition or cash; failed
pumps clear on repair. Two recovery gaps: an in-flight irrigation order is not
stopped by a pump failure (PUMP-02), and the construct recovery path is
unreachable with the opening fleet and inert at completion (PUMP-06). The lien
guard applies to structure sales (not to a standalone pump, which has no sale
outlet and is disposed instead).

## Evidence matrix

| Failure mode | Rejection path | Specific? | Non-destructive? | Actionable path | Evidence class |
|---|---|---|---|---|---|
| Overdue inspection | Night `INFRASTRUCTURE_INSPECTION_DUE` notice (not a tool rejection); status `enablingTool` | yes | yes | `inspect_infrastructure_asset` | source-verified |
| Failed pump (asset) | `get_infrastructure_status` `failed`, `waterServiceAvailable:false`, `enablingTool:'repair_infrastructure_asset'` | yes | yes | `repair_infrastructure_asset` (15,000c) | source-verified |
| Blocked new irrigation | `IRRIGATION_ASSET_FAILED` with `failedAssetIds`, `failedKinds`, `enablingTool` | yes | yes (returns input state) | repair; then retry | source-verified |
| Blocked pasture | `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset` (`housing.ts` 589–600) | partial (no asset id in code; data lacks id) | yes | repair | source-verified |
| Stock water outage | `waterSystemStatus` failed; `manage_livestock` / `manage_animal_care` return `PREREQUISITE` + `repair_infrastructure_asset`; Night `STOCK_WATER_PUMP_FAILED` names the pump | yes | yes | repair | source-verified |
| In-flight irrigation after failure | **none** — notice only (PUMP-02) | n/a | n/a | `PUMP_DEPENDENT_ORDER_BLOCKED` notice names repair, but no pause/fail | source-verified |
| Lost housing capacity | `barnCapacityLossHead` / `failedInfrastructureCount('barn')` — pump does not affect housing | n/a | n/a | `repair_structure`/`repair_infrastructure_asset` | source-verified |
| Raised spoilage | `failedStorageSpoilageFactor` — pump does not affect spoilage | n/a | n/a | storage repair | source-verified |
| Storm damage at cap | 40% cap; `STRUCTURE_STORM_DAMAGE` notice | yes | yes | `repair_infrastructure_asset` | source-verified |
| Flood exposure | up to 15% (25% with runoff — PUMP-08); `FLOOD_ASSET_DAMAGE` | yes | yes | `protect_flood_assets` / repair | source-verified |
| Lien-blocked sale | `sell_structure` lien guard (`SALE_REQUIRES_LIEN_RELEASE`) is structure-scoped; a standalone pump is not sold — `dispose_infrastructure_asset` refuses while a linked structure exists | yes (structure) | yes | `release_lien` / `sell_structure` / `dispose` | source-verified |
| Repair while broke | `INSUFFICIENT_CASH` with `requiredCents` and `borrow_operating_line` | yes | yes | borrow, then repair | source-verified |
| Repair on healthy asset | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED` | yes | yes | none needed | source-verified |
| Rejected construct repair | `PRECONDITION_FAILED` (`NO_CONSTRUCT_REMAINING` / not bound); no cash, no condition | yes | yes | inspect status; repair directly | source-verified |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `register_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets`, `dispose_infrastructure_asset`, `irrigate_field` gate | source-verified |
| Exact schema | repair `{assetId, work_order_id?, order_id?}`; status read-only; protect admits asset ids | source-verified |
| Availability predicate | interactive phases M/A/E (mutations), `*` (status) | source-verified |
| Dispatcher | validation runs before the handler; failures return envelopes, not exceptions | source-verified |
| Handler | full rejection codes in `registry/infrastructure.ts`; `PRECONDITION_FAILED` reasons are specific | source-verified |
| Engine mutation | `repairInfrastructureAsset` short-circuits healthy assets and throws only on unknown id (caught by handler) | source-verified |
| Scheduler/Night caller | Night writes due/failure notices and pump-dependent notices; order gate rejects at booking | source-verified |
| Persisted state & invariants | failed/repair state on the asset; no rejected call changes `ledger`, `finance.cashCents`, or `conditionPct` | source-verified |
| Observation/alert | status/assetWatch enabling tools; notices carry `enablingTool` | source-verified |
| Ledger/NAV settlement | no ledger move on rejection; repair posts `repairs`/`cash`; NAV restores on success | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `validatePastureAssignment`, `waterSystemStatus`, `assertIrrigationOrderGates` | source-verified |

## Notes

- The pump has no sale outlet: `dispose_infrastructure_asset` is the retirement
  path and refuses while a linked structure exists. That is a clean guard, but
  it means "lien-blocked sale" is not a pump scenario.
- A rejected repair with a bad work-order id returns `PRECONDITION_FAILED` and
  leaves cash/condition untouched (verified in handler ordering).

