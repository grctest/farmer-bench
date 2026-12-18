# Stage 5 — Build, repair and condition restoration

**Stage verdict: Partially functional** — condition restoration, cash discipline and idempotency are fully wired; the construct/repair helpers leave stale notice stamps (`FN-CONSTRUCT-NOTICE-STAMP`, shared with stage 3).

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | `repair_infrastructure_asset` (`operations`, action `repair_infrastructure`, phase M/A/E, order 59.93). Generated schema admits `assetId`/`asset_id`, `order_id` (canonical snake alias of the handler's `work_order_id`/`order_id` reads); handler validation checks a *complete* `construct` work order bound by `assetId`. |
| Registration / availability predicate | Always admitted; rejects `UNKNOWN_ID`, `PRECONDITION_FAILED` (`NO_REPAIR_NEEDED`, `NO_CONSTRUCT_REMAINING`, unbound work order), `INSUFFICIENT_CASH`. |
| Handler | `infrastructureToolEntries[2].invoke` (`infrastructure.ts:307–412`). With a work order id, requires `status === 'complete'`, `operation === 'construct'`, `effectData.kind === 'construct_infrastructure'` and matching `assetId` (`:316–344`), then calls `applyInfrastructureConstruction`. Otherwise checks cash and calls `repairInfrastructureAsset`. |
| Engine mutation | `repairInfrastructureAsset` (`:1002–1060`): sets `conditionPct: 100`, `failed: false`, stamps inspection date and optional `lastConstructWorkOrderId`/`lastConstructMachineId`; posts one `repairs`/`cash` ledger pair of `repairCostCents` only when >0; returns unchanged state when `failed !== true && conditionPct >= 100`. `clearLinkedStorageFailure` (`:975–1000`) does the same for a linked storage asset without a second charge. `applyInfrastructureConstruction` (`:1066–1152`) adds `CONSTRUCT_CONDITION_GAIN_PCT = 10` (**committed-artifact**, `:111`), caps at 100, is idempotent on `lastConstructWorkOrderId`, posts no cash and emits `INFRASTRUCTURE_CONSTRUCTED`. `applyStructureConstruction` (`:1540–1661`) mirrors this for fixed structures with resale recompute. |
| Scheduler / Night caller | Repair is synchronous via the tool; construct restoration is bound to a work order that the scheduler must complete. A failed/unbound work order never grants condition. |
| Persisted state / invariants | `failed`, `conditionPct`, last-inspect stamps, `lastConstructWorkOrderId`; bounded by `assertInfrastructureState`. |
| Observation / alert | `repair_infrastructure_asset` result reports `{assetId, repaired, costCents}` or `{constructed:true, conditionPct, conditionGainApplied, costCents:0}`; `INFRASTRUCTURE_CONSTRUCTED` notice on construct. |
| Ledger / NAV settlement | Cash repair posts once (`accountBalanceCents` mirrors `finance.cashCents`); construct path posts no cash. Repair restores NAV by removing the failure write-down in `infrastructureAssetNavValueCents`. |
| Exact source symbols | `repairInfrastructureAsset` (`:1003`), `applyInfrastructureConstruction` (`:1066`), `applyStructureConstruction` (`:1540`), `clearLinkedStorageFailure` (`:975`), `CONSTRUCT_CONDITION_GAIN_PCT` (`:111`), `createOperationWorkOrder` (`registry-work-orders.ts:822–906`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — single repair tool with both cash and construct paths | source-verified | `infrastructure.ts:298–414` |
| Reachable | PASS — work-order binding validated against persisted `construct_infrastructure` effect | source-verified | `infrastructure.ts:316–344`, `registry-work-orders.ts:843–869` |
| Executed | PASS — synchronous state + ledger write; failed job refused with no state change | source-verified | `infrastructure.ts:330–375` |
| Effective | PASS — condition to 100 and `failed:false`; construct grants exactly 10 points, idempotently | source-verified | `infrastructure-assets.ts:1015–1025`, `:1095–1125` |
| Observable / recoverable | **PARTIAL** — the repair helper clears both notice stamps (`withoutNoticeStamps`) but the construct helper and inspection do not, so a later same-year failure is not re-notified (FN-CONSTRUCT-NOTICE-STAMP) | source-verified | `infrastructure-assets.ts:1016`, `:1101–1125`, `:295–312` |
| Settled / durable | PASS — cash posts once; a rejected repair mints no condition or cash | source-verified | `infrastructure.ts:377–411` |
| Repeatable / economical | PASS technically — second cash repair returns `NO_REPAIR_NEEDED`; a duplicate work order id returns `NO_CONSTRUCT_REMAINING` | source-verified | `infrastructure-assets.ts:1014`, `:1083–1094` |

**Finding links:** `FN-CONSTRUCT-NOTICE-STAMP` (Medium).
