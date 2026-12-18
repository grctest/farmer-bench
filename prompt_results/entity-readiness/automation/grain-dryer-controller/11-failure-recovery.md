# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Every rejection is a registered result code on a registered tool. |
| Reachable | PASS | Each failure is reachable from source (scale at opening, duplicate after purchase, outage via `report_grid_outage`, wear via worked Nights). |
| Executed | PASS | Handlers return before posting or mutating on each refusal. |
| Effective | PARTIAL | Codes are specific and non-destructive; several carry no enabling tool or a phantom one. |
| Observable and recoverable | PARTIAL | Scale/cap/cash/duplicate are readable; no-dryer and worn-asset remedies misdirect. |
| Settled and durable | PASS | No failed automation mints inventory or cash; the once keys block replays. |
| Repeatable and economical | PARTIAL | Retry after adding land/cash works; dryer and worn-asset recovery do not. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`, `manage_storage`. |
| Registration/availability predicate | Operations/storage/infrastructure entries as registered; no hidden gates. |
| Handler | `buyAutomationAsset`, `setAutomation`, `serviceAutomationAsset`, `reportGridOutage`, `refuelDryer`. |
| Engine mutation | Failure branches return the original `state` reference before ledger or asset writes. |
| Scheduler/Night caller | Worn/no-power/no-dryer branches log executions and notices without wearing the asset. |
| Persisted state/invariants | No partial writes; ledger stays balanced. |
| Observation | Codes plus `data` reasons; `POWER_UNAVAILABLE`, `AUTOMATION_NO_DRYER`, `AUTOMATION_RULE_ADVISORY`, condition alerts. |
| Ledger/NAV settlement | No posting on refusal; once keys prevent double posting on retry. |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`; `src/farmbench/engine/automation.ts#runNightAutomations`. |

## Entity-specific checks

| Failure | Rejection and visibility | Recovery | Non-destructive? |
|---|---|---|---|
| Scale not met | `SCALE_NOT_MET`; data has `currentScale`, `minScale`, `scaleBasis`, `capitalCents` | Acquire field acres | Yes |
| Cap exceeded | `RECORD_CAP_EXCEEDED`; data echoes the kind profile | Sell another automation asset | Yes |
| Insufficient cash | `INSUFFICIENT_FUNDS`; data echoes the profile | Borrow/earn; no enabling tool named | Yes |
| Duplicate purchase | `PRECONDITION_FAILED`, `reason: ALREADY_INSTALLED`, `enablingTool: get_automation_status` | Service or sell the existing one | Yes |
| Unbound/advisory rule | `AUTOMATION_RULE_ADVISORY`; execution `no_execution_seam` | `set_automation` with `assetId`/`ruleId` | Yes (adds a notice) |
| No power | `power_unavailable`; `POWER_UNAVAILABLE` | `get_power_status`, `refuel_generator`, `report_grid_outage` | Yes |
| Worn-out condition | `AUTOMATION_ASSET_WORN_OUT` alert | Alert says `service_automation`; notice map says `buy_automation` | Yes |
| Failed Night execution | `applied:false` with a reason, persisted in `lastAutomationNight` | Reason text; no dedicated retry verb | Yes |
| No dryer | `AUTOMATION_NO_DRYER` | `manage_storage` (manual drying) | Yes |

- **No mint on failure.** Every refusal returns before `postLedgerEntry`; the Night effect's replay guard (`hasLedgerOnceKey(dryerBatchOnceKey)`) prevents a re-run from double-charging fuel or double-drying.
- **Actionable path gaps.** `INSUFFICIENT_FUNDS` names no enabling tool; `AUTOMATION_NO_DRYER` cannot be resolved for the controller; a worn asset's notice points to a refused purchase.
- **Rule failure is not silent.** The execution log and the advisory notice both persist, and `get_power_status`/`get_automation_status` expose the last Night.

## Findings

- `GDC-06` **Medium** - worn-out map.
- `GDC-07` **Medium** - advisory recovery text.
- `GDC-10` **Medium** - dryer recovery hints.
- `GDC-18` **Low** - stale rules after sale.

Back to the [pack index](README.md).
