# Stage 9 — Observation and alerts (auto scraper, rerun3)

Verified current: `get_automation_status`, `get_power_status` and `buildObservation` disclose condition, load, rule, last execution and enabling tools; alert helpers have live callers; worn-out alert names `service_automation`. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status tool | `tools/registry/operations.ts#get_automation_status` | source-verified | pass |
| Condition alerts live caller | `automationAssetConditionAlerts` via `get_automation_status` and `observe-views.ts` | source-verified | pass |
| Service observation live caller | `automationServiceObservation` via `get_automation_status` and `observe-views.ts` | source-verified | pass |
| Power alert live caller | `lowGeneratorReserveAlert` via `get_power_status` and `observe-views.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status`, `get_power_status`.
- **Handler:** returns service observation, condition alerts, low-reserve alert.
- **Observation:** `buildObservation` merges automation notices with deadlines/enabling tools.

## Findings / now-fixed

- No current finding. A-F2 (worn-out enabling tool) resolved at source.
