# 11 — Failure modes and recovery

All gates below were traced to the exact branch that returns `{state, code}` with the **original** state (no cash, inventory, ledger, asset or condition mutation). No failed path mints inventory or cash.

| Failure | Where | Code | Actionable recovery |
|---|---|---|---|
| Scale not met | `buyAutomationAsset` | `SCALE_NOT_MET` | data returns `currentScale`, `minScale`, `scaleBasis`; enabling tool `get_automation_status` |
| Asset cap exceeded | `buyAutomationAsset` | `RECORD_CAP_EXCEEDED` | enabling tool `sell_automation` |
| Insufficient cash (buy) | `buyAutomationAsset` | `INSUFFICIENT_FUNDS` | enabling tool `borrow_operating_line` |
| Duplicate purchase | `buyAutomationAsset` | `ALREADY_INSTALLED` → boundary `PRECONDITION_FAILED` | data returns `reason: 'ALREADY_INSTALLED'`; enabling tool `get_automation_status` |
| Unknown product | `buy_automation` / `set_automation` | `UNKNOWN_PRODUCT` / `VALIDATION_ERROR` | allowed list returned |
| Unknown linked herd/field | `buyAutomationAsset` / `set_automation` | `UNKNOWN_ID` / `UNKNOWN_FIELD` | bind a valid persisted id |
| Bad rule kind / binding mismatch | `set_automation` | `VALIDATION_ERROR` | `data.allowed` / `ruleKind` returned |
| Conflicting rule on asset | `set_automation` | `VALIDATION_ERROR` | `conflictingRuleId` returned |
| Unbound/advisory rule | `runNightAutomations` | execution `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | notice names `set_automation` / `service_automation` / `buy_automation` |
| No power | `runNightAutomations` | execution `power_unavailable` + `POWER_UNAVAILABLE` | `enablingTool: 'refuel_generator'`; buy generator; `report_grid_outage` / `get_power_status` |
| Worn-out asset | `assetForRule` returns undefined | `no_execution_seam` advisory (worn-out text) | `service_automation` |
| Service at full condition | `serviceAutomationAsset` | `NO_REPAIR_NEEDED` → boundary `PRECONDITION_FAILED` | no fee charged |
| Service unknown asset | `serviceAutomationAsset` | `UNKNOWN_ID` | valid `assetId` |
| Service insufficient cash | `serviceAutomationAsset` | `INSUFFICIENT_FUNDS` | `borrow_operating_line` |
| Sale at 0 condition | `sellAutomationAsset` | `PRECONDITION_FAILED` | nothing posted |
| Sale unknown asset | `sellAutomationAsset` | `UNKNOWN_ID` | valid `assetId` |

## Non-destructive proof points

- Every `buyAutomationAsset` gate returns before `postLedgerEntry`; the ID sequence (`programsState.funds.automation_asset_seq`) is only advanced on a successful purchase.
- `serviceAutomationAsset` checks `NO_REPAIR_NEEDED`/`INSUFFICIENT_FUNDS` before posting.
- `sellAutomationAsset` checks existence and `proceedsCents > 0` before posting.
- Night advisory/power branches only append notices and execution records; no inventory/cash/herd change.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Specific rejection codes | `automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`, `#sellAutomationAsset` | source-verified |
| Recovery guidance in refusal data | `operations.ts#buy_automation`, `#set_automation` | source-verified |
| Advisory/power enabling tools | `automation.ts#runNightAutomations` | source-verified |
| No post on failure | gate ordering in `automation-assets.ts` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
