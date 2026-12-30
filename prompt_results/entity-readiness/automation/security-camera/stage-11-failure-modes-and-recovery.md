# Stage 11 — Failure modes and recovery

## Enumerated modes

| Mode | Trigger | Code | State changed? | Actionable path |
|---|---|---|---|---|
| Scale not met | `scaleForAsset < minScale` (camera minScale 0 → unreachable) | `SCALE_NOT_MET` | no (handler returns input state) | `currentScale` + `scaleBasis` returned; grow enterprise |
| Cap exceeded | 20 assets installed | `RECORD_CAP_EXCEEDED` | no | `enablingTool: sell_automation` returned |
| Insufficient cash | cash < 400,000 | `INSUFFICIENT_FUNDS` | no | `enablingTool: borrow_operating_line` returned |
| Duplicate purchase | same-kind asset already present | `PRECONDITION_FAILED` (reason `ALREADY_INSTALLED`) | no | status tool / existing asset list; sell or keep |
| Unknown asset | `service_automation` / `sell_automation` on missing id | `UNKNOWN_ID` | no | `get_automation_status` lists assets |
| Already full | `service_automation` at condition 100 | `PRECONDITION_FAILED` (reason `NO_REPAIR_NEEDED`) | no | returns `conditionPct`, `annualMaintenanceCents` |
| Unbound / disabled rule | enabled rule with no serviced asset | execution `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | camera state no; log/notice yes | advisory names `buy_automation` / `service_automation` / `set_automation` |
| Worn out (0%) | condition reaches 0 | rule `no_execution_seam`; `AUTOMATION_ASSET_WORN_OUT` alert | no execution | `service_automation` |
| No power | outage, backup < 0.5 kW | `power_unavailable` + `POWER_UNAVAILABLE` notice | no execution | `refuel_generator`, `buy_automation` (generator), `get_power_status` |
| Failed Night execution | effect returns no-op (camera branch) | `AUTOMATION_SECURITY_MONITORED` notice; `applied` reflects `didWork` | no inventory/cash mint | `get_automation_status` |
| Second camera | duplicate | `PRECONDITION_FAILED` | no | n/a |

## What was checked

- Every engine refusal in `buyAutomationAsset` / `serviceAutomationAsset` /
  `sellAutomationAsset` returns `{ ok: false, code }`; the tool handlers return
  the original `state` on refusal, so no partial mutation, ledger posting or
  id allocation happens.
- No failed automation path mints inventory or cash: the camera branch of
  `applyAutomationEffect` returns the input state; the theft post is a debit;
  the ledger uses `postLedgerEntry` only after all gates pass.
- `serviceAutomationAsset` checks `NO_REPAIR_NEEDED` before posting and
  `INSUFFICIENT_FUNDS` before posting.
- The Night path records a specific reason for every skipped rule/asset
  (`no_execution_seam`, `power_unavailable`, `no_enabled_rule`,
  `asset_already_executed_tonight`, `above_threshold`, `already_scheduled`).

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `buy_automation`, `service_automation`, `sell_automation`, `set_automation` |
| Provider schema | generated schemas for each (plus hand-written `sell_automation`) |
| Availability | phase `M/A/E`; status/read tools `*` |
| Handler | returns `state` unchanged on every refusal |
| Engine mutation | none on refusal |
| Scheduler / Night caller | refusal reasons in `executions` |
| Persisted state | unchanged on refusal |
| Invariants | hold (no mutation to violate) |
| Observation / alert | advisory / power notices + condition alerts |
| Ledger / NAV | unchanged on refusal |
| Exact source symbol | `buyAutomationAsset`, `serviceAutomationAsset`, `runNightAutomations` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Refusals are non-destructive | `automation-assets.ts:152-250,549-600`, `operations.ts:800-930` | source-verified |
| Specific codes and enabling tools | `operations.ts:800-831`, `automation.ts:764-826` | source-verified |
| No mint on failed camera Night | `automation-effects.ts:1021-1037` | source-verified |

## Outcome

**Fully functional** in source.

