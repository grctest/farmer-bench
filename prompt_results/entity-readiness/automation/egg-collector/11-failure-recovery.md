# 11 — Failure modes and recovery

## Verdict

**Fully functional** — every enumerated failure is specific, non-destructive, and leaves an actionable path; no failure mints inventory or cash.

## Evidence matrix

| Failure | Code | Non-destructive | Recovery path | Source | Evidence |
|---|---|---|---|---|---|
| Scale not met (<200 layer head) | `SCALE_NOT_MET` | original state returned | `data.currentScale`, `minScale`, `scaleBasis`, `enablingTool: get_automation_status`; buy more layers | `buyAutomationAsset` / `buy_automation` handler | source-verified |
| Asset cap (20) | `RECORD_CAP_EXCEEDED` | original state | `enablingTool: sell_automation` | `buyAutomationAsset` handler | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | original state, no ledger | `enablingTool: borrow_operating_line` | `buyAutomationAsset` handler | source-verified |
| Duplicate purchase / second link | `ALREADY_INSTALLED` → tool `PRECONDITION_FAILED` (`data.reason`) | original state | `get_automation_status`; sell or link another herd | `buyAutomationAsset` handler | source-verified |
| Unknown asset kind | `UNKNOWN_PRODUCT` | original state | `get_automation_status.profiles` | handler | source-verified |
| Unknown `linkedId` | `UNKNOWN_ID` | original state | correct herd/field id | `buyAutomationAsset` | source-verified |
| Unbound / advisory rule | `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | no production/cash/herd mutation (a notice is appended) | message names `set_automation` / `buy_automation` / `service_automation` | `runNightAutomations` | source-verified |
| No power | `power_unavailable` + `POWER_UNAVAILABLE` | no effect, no wear | `refuel_generator` / `buy_automation` (generator) / `get_power_status` | `runNightAutomations` | source-verified |
| Worn-out asset | rule advisory ("worn out (0%)") | asset not executed | `service_automation` | `assetForRule` + `runNightAutomations` | source-verified |
| Service at full condition | `NO_REPAIR_NEEDED` → `PRECONDITION_FAILED` | no ledger, no double charge | `get_automation_status` | `serviceAutomationAsset` handler | source-verified |
| Service with insufficient cash | `INSUFFICIENT_FUNDS` | no ledger | `borrow_operating_line` | `serviceAutomationAsset` | source-verified |
| Failed Night execution | `applied:false` execution entry; no lot | no inventory/cash mint | next Night after fixing gate | `executeAutomationAsset` | source-verified |
| Sell worn-out asset at 0% | `PRECONDITION_FAILED` | no ledger | service first | `sellAutomationAsset` | source-verified |
| No eggs available | returns unchanged state, empty notes; no wear | no lot | next Night | `autoEggCollection` | source-verified |

## Trace

- **Public tools:** `buy_automation`, `service_automation`, `sell_automation`, `set_automation`, `report_grid_outage`, `get_power_status`, `get_automation_status`.
- **Engine:** `buyAutomationAsset` returns the original `state` on every refusal; `runNightAutomations` skips `executeAutomationAsset` on every failed gate; `autoEggCollection` returns `state` when `collected <= 0`; `useAutomationAsset` only decrements on a real effect.
- **Persisted state:** no state change on refusal (except the advisory/power notices and the execution log, which are metadata, not economics).
- **Exact symbols:** `buyAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `executeAutomationAsset`, `autoEggCollection`, `assetForRule`.
- **Evidence class:** source-verified.

## Notes

- `ALREADY_INSTALLED` is engine-specific and intentionally re-coded at the tool boundary as `PRECONDITION_FAILED` with `data.reason` retained; `NO_REPAIR_NEEDED` is also mapped to `PRECONDITION_FAILED` with `data.reason`.
- EC-F2: the advisory notice is actionable in prose but not via a structured `enablingTool`; EC-F6: an idle/unbound asset still incurs the labour-upkeep posting.

