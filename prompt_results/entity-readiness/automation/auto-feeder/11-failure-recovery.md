# 11. Failure modes and recovery

## Scope

Enumerate every refusal/failure mode for an `auto_feeder`, its code, its state
effect and the recovery path; confirm no failed automation mints inventory or
cash.

## Failure matrix (source-verified)

| Failure | Code / record | State effect | Recovery path |
|---|---|---|---|
| Scale below 40 head in the linked herd | `SCALE_NOT_MET` (engine) via `buy_automation` | No posting; returns `currentScale`, `minScale`, `scaleBasis`, `enablingTool: get_automation_status` | Grow the herd to 40+ or link a qualifying herd |
| 20-asset cap reached | `RECORD_CAP_EXCEEDED` | No posting; `enablingTool: sell_automation` | Sell an asset through `sell_automation` |
| Not enough cash | `INSUFFICIENT_FUNDS` | No posting; `enablingTool: borrow_operating_line` | Borrow operating line / raise cash |
| Duplicate same-kind/link | Engine `ALREADY_INSTALLED`, tool `PRECONDITION_FAILED` with `reason: ALREADY_INSTALLED` | No posting | `get_automation_status` to see the existing asset; reuse or sell it |
| Missing `linkedId` on `auto_feeder` purchase | Engine `VALIDATION_ERROR` | No posting | Pass `linkedId` of a persisted herd (weak hint — AF-L4) |
| Unknown `linkedId` | `UNKNOWN_ID` | No posting | Use `get_herd_status` to get a valid id |
| Unbound / ambiguous rule | Execution `applied:false, reason:no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | Notices + execution log only; no cash/inventory/condition change | `set_automation` with the matching `assetId` and a distinct `ruleId`, or `buy_automation` |
| Worn-out asset (0%) | Advisory text names `service_automation` | Asset excluded from `assetForRule`; no execution | `service_automation` (180,000¢ at 0%) |
| No power (grid down, no/insufficient generator) | Execution `power_unavailable` + `POWER_UNAVAILABLE` | No feed draw, no wear; notice only | `refuel_generator`, `report_grid_outage`, or `buy_automation` for a generator (hint gap AF-L3) |
| No feed inventory | `AUTOMATION_NO_FEED` (mapped to `order_input`) | No inventory/reserve change; no wear | Buy/order feed |
| Held/contaminated feed only | `AUTOMATION_FEED_HELD` → `manage_livestock` | No feed drawn from held lots; no wear | Release or dispose via `manage_livestock` |
| Service at full condition | Tool `PRECONDITION_FAILED`, `reason: NO_REPAIR_NEEDED` | No cash posting | Nothing needed |
| Night execution with no asset | Advisory notice | No economic mutation | Buy the asset |

No failure path mints inventory or cash: purchases post only after all gates;
the only successful effects move value from a lot to a herd reserve;
advisory/power/feed failures return before mutation. The `AUTOMATION_NO_FEED`
return uses the same state reference (`effect.state !== state` false), so
`didWork` is false and no condition is lost.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Gates return before any ledger posting | source-verified | `automation-assets.ts#buyAutomationAsset` |
| Codes are registered / specific | source-verified | `tool-codes.ts`; `operations.ts` buy/sell/service handlers |
| Rule/power failures are non-destructive | source-verified | `automation.ts#runNightAutomations` |
| No-op effect codes suppress wear | source-verified | `automation.ts#NO_OP_EFFECT_CODES`, `executeAutomationAsset` |
| No failed path creates inventory/cash | source-verified | `autoFeed` returns; `buyAutomationAsset` ordering |

## Judgement

**Pass with minor hint defects.** All eight requested failure modes are
specific and non-destructive, and no failed automation path mints value. The
only ergonomic gaps are the missing-`linkedId` message (AF-L4) and the power
recovery hint (AF-L3).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional

**Post-remediation (2026-12-30):** AF-L3/AF-L4 implemented — the
`POWER_UNAVAILABLE` recovery hint is seam-derived and the missing-`linkedId`
refusal names `linkedId`/`get_herd_status`. Verified by
`tests/unit/engine/auto-feeder-readiness.test.ts`.
