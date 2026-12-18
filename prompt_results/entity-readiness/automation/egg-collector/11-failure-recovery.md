# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Every failure is returned by a registered tool or recorded in the Night execution log. |
| Reachable | PASS | Each path is a real branch of `buyAutomationAsset`, `runNightAutomations`, `assetForRule` or `serviceAutomationAsset`. |
| Executed | PASS | Each rejection returns the input state (tool paths) or a bounded notice (Night paths). |
| Effective | PASS | No rejection mints inventory or cash; each carries a specific code or reason. |
| Observable and recoverable | PARTIAL | Most carry an enabling tool; three hint/schema gaps are recorded below. |
| Settled and durable | PASS | Rejections change no persisted economics; notices are uniquely id'd. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `get_power_status`, `report_grid_outage`, `refuel_generator`. |
| Registration/availability | `operationsToolEntries` / `infrastructureToolEntries`; phase gates per entry (mutations M/A/E, reads `*`). |
| Handler | `operations.ts` invokes; engine guards in `automation-assets.ts` and `automation.ts`. |
| Engine mutation | Each refusal returns before a ledger/state write; Night refusals append one notice and one execution row. |
| Scheduler/Night caller | `runNightAutomations` for the Night rows. |
| Persisted state/invariants | Rejected calls leave state identical; the dispatcher's state-hash witness reports before = after. |
| Observation | Tool `code`/`data`, `NOTICE-AUTO-*` notices, `lastAutomationNight`. |
| Ledger/NAV settlement | None on refusal. |
| Exact source symbol | `buyAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `assetForRule`, `assetsForRuleKind`, `powerAvailable`. |
| Evidence class | **source-verified**. |

## Entity-specific checks (one row per required failure)

| Failure | Code/reason | Specific? | Non-destructive? | Actionable path |
|---|---|---|---|---|
| Scale not met (199 layer head) | `SCALE_NOT_MET` with `kind`, `capitalCents`, `minScale: 200`, `scaleBasis: 'head'`, `currentScale` | Yes | Yes - no posting | Grow the flock or link a qualifying herd. |
| Record cap exceeded (20 assets) | `RECORD_CAP_EXCEEDED` with profile numbers | Yes | Yes | `sell_automation` exists but is not named in the refusal (Low, EC-F13). |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `capitalCents` | Yes | Yes | Borrow or sell; the refusal names no tool (Low, EC-F13). |
| Unbound/advisory rule | `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | Yes | Yes - one notice | Prose names `buy_automation`/`set_automation`; no `enablingTool` field (EC-F7). |
| No power | `power_unavailable` + `POWER_UNAVAILABLE` | Yes | Yes - no wear | Names `refuel_generator`/`buy_automation`; `get_power_status` map. |
| Worn-out condition | Asset excluded; advisory; `AUTOMATION_ASSET_WORN_OUT` alert | Yes | Yes | `service_automation` with pro-rated price. |
| Rule accepted but can never bind | No rejection | No | Yes | None until the rule is edited (EC-F12). |
| Collector with no layer herd | `applied: false`, reason `asset_executed:egg_collector`, no note | No | Yes | None in-tool; sell/re-link impossible (EC-F4). |
| Duplicate purchase | `PRECONDITION_FAILED`, `reason: ALREADY_INSTALLED`, `enablingTool: get_automation_status` | Yes | Yes | Status shows the existing asset. |
| Service at full condition | `PRECONDITION_FAILED`, `reason: NO_REPAIR_NEEDED` | Yes | Yes | Status shows 100%. |
| Sell unknown/zero-condition asset | `UNKNOWN_ID` / `PRECONDITION_FAILED` | Yes | Yes | Status lists valid ids. |

- No failed automation path mints inventory or cash: the egg effect only builds a changed state when `collected > 0`, and every purchase/service/sale refusal returns the input state before `postLedgerEntry`.

## Findings

- [EC-F4 (Medium)](findings-and-fixes.md#ec-f4).
- [EC-F7 (Low)](findings-and-fixes.md#ec-f7).
- [EC-F12 (Low)](findings-and-fixes.md#ec-f12).
- [EC-F13 (Low)](findings-and-fixes.md#ec-f13).

Back to the [pack index](README.md).
