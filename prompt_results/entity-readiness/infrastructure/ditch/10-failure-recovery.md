# 10. Failure modes and recovery

## Scope

Enumerate overdue inspection, failed asset, blocked field, lost housing/storage
capacity, raised spoilage, storm damage at the cap and a lien-blocked sale.
Each rejection must be specific and non-destructive, leave an actionable path,
and a rejected repair must not mint condition or cash.

## Verdict

**Partially functional.** The `ditch`-specific rejections are specific,
non-destructive and name the next tool; a rejected repair mints nothing. The
one broken recovery path is the construct route
([DITCH-01](findings-and-fixes.md)) plus the inert completion
([DITCH-02](findings-and-fixes.md)) and stale service derate after
disposal ([DITCH-09](findings-and-fixes.md)).

## Failure-mode matrix

| Failure mode | Rejection code / state | Specific? | Non-destructive? | Actionable path | Evidence class |
|---|---|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice (`enablingTool: inspect_infrastructure_asset`); status `overdueDays > 0` | yes | yes (no state damage until a roll fails) | inspect; or accept risk | source-verified |
| Failed asset (ditch) | `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_FAILED_DITCH`; status `failed:true`; condition −15; assetWatch `blocked` | yes (`failedAssetIds`, kind) | yes | `repair_infrastructure_asset` (cash 15,000c) or construct claim | source-verified |
| Blocked field | scheduler pause `FIELD_BLOCKED_BY_DITCH` + ids/kinds/scope; message names repair + `resume_work_order` | yes | yes (order paused, not cancelled) | repair then resume | source-verified |
| Construct route for the failed field | order paused/skipped because the field is blocked | n/a | state preserved | **dead** unless another field is used — DITCH-01 | source-verified |
| Lost housing capacity | `HOUSING_FULL` with `failedBarns`, `nominalCapacityHead`; barn loss is 20 head | yes | yes | `repair_structure` | source-verified |
| Raised spoilage | `STRUCTURE_FAILED` on storage entry; night shrink × `failedStorageSpoilageFactor` | yes | yes | `repair_infrastructure_asset` (linked bin/silo) | source-verified |
| Storm damage at the cap | condition −40 max; `STRUCTURE_STORM_DAMAGE` notice names repair tools | yes (except write-down text, DITCH-10) | yes | `repair_structure` / `repair_infrastructure_asset` | source-verified |
| Flood exposure at the cap | condition −15 base (−25 with runoff); `FLOOD_ASSET_DAMAGE`; `floodProtected` clears | yes | yes | `protect_flood_assets` with `payForSandbags` | source-verified |
| Lien-blocked sale | applies to `sell_structure` (a ditch has no sale outlet); `SALE_REQUIRES_LIEN_RELEASE` → `pay_off_lien` / `release_lien` | yes | yes | clear the lien | source-verified |
| `dispose_infrastructure_asset` | refused while a live structure links (`PRECONDITION_FAILED` + `sell_structure`); otherwise removes, no cash | yes | yes, but leaves stale field derate — DITCH-09 | repair/re-instate or accept stale derate | source-verified |
| Repair with unknown asset | `UNKNOWN_ID` | yes | yes (state returned unchanged) | `get_infrastructure_status` | source-verified |
| Repair with no cash | `INSUFFICIENT_CASH` (`borrow_operating_line`) | yes | yes | borrow | source-verified |
| Repair of a healthy asset | `PRECONDITION_FAILED` / `NO_REPAIR_NEEDED` | yes | yes | none needed | source-verified |
| Repair with a bogus work order | `PRECONDITION_FAILED` (`no completed construct work order` / `not bound` / `NO_CONSTRUCT_REMAINING`) | yes | yes | `start_work_order` | source-verified |
| Repair with a paused/failed order | fails the `status === 'complete'` check | yes | yes | complete the order | source-verified |
| Re-inspect failed asset | returns `OK`/`failed:false` while state stays failed — DITCH-06 | **no** | yes | still repair | source-verified |
| Registration over cap / duplicate / unknown field | `RECORD_CAP_EXCEEDED` / `VALIDATION_ERROR` / `UNKNOWN_FIELD`; no cash posted (state returned unchanged) | yes | yes | fix the field / free a slot | source-verified |

## No-mint verification

| Path | Condition/cash mint? | Evidence |
|---|---|---|
| Rejected direct repair (no cash) | returns `state` unchanged → no condition, no cash | source-verified |
| Rejected construct claim (bad order / replay) | `applied:false` / `PRECONDITION_FAILED`, state returned unchanged | source-verified |
| Cancelled / paused construct order | completion path not reached; claim fails the `complete` check | source-verified |
| Double inspection failure on an already-failed asset | `newlyFailed` guard prevents a second −15 | source-verified |
| Repeated repair of a healthy asset | early return (`state` identity) | source-verified |
| Duplicate registration ids | `addInfrastructureAsset` throws; handler discards the ledger | source-verified |
| Second `repair_structure` cash on the same structure | structure repair guards its own cash and calls `clearLinkedStorageFailure` (no second charge) | source-verified |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public recovery tools | `repair_infrastructure_asset`, `start_work_order` (`operation:'construct'`, `assetId`), `activate_work_order`, `resume_work_order`, `dispose_infrastructure_asset`, `protect_flood_assets` | source-verified |
| Rejection authority | handler precondition checks + `infrastructureFieldGate` + scheduler pause; codes: `UNKNOWN_ID`, `PRECONDITION_FAILED`, `INSUFFICIENT_CASH`, `FIELD_BLOCKED_BY_*`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED` | source-verified |
| Persisted state | a rejected call returns the input state; paused orders retain status and `pausedReason` | source-verified |
| Invariants | every rejected/written state passes `assertInfrastructureState`; rejected paths never split the failed date pair | source-verified |
| Observation | notices/status name the enabling tool; `assetWatch.pausedWorkOrderIds` cites the blocked order | source-verified |
| Ledger/NAV | rejected paths post nothing; repair posts once; NAV restored only on success | source-verified |
| Exact source symbols | `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureFieldGate`, `infrastructureBlocksField`, `pauseWorkOrder`, `createOperationWorkOrder`, `dispose_infrastructure_asset` | source-verified |

## Evidence class

`source-verified`. No runtime probe was run.

