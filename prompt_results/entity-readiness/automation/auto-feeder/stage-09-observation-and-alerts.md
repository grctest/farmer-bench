# Stage 9 — Observation and alerts (auto feeder, rerun3)

Verified current: `get_automation_status`, `get_power_status` and `buildObservation` disclose condition, load, rule, last execution and enabling tools; the previously "test-only" alert helpers have live callers. Verdict: mostly functional (AF-02 doc).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status tool | `tools/registry/operations.ts#get_automation_status` (`:959-960`) | source-verified | pass |
| Condition alerts live caller | `automationAssetConditionAlerts` called by `get_automation_status` and `observe-views.ts` | source-verified | pass |
| Service observation live caller | `automationServiceObservation` called by `get_automation_status` and `observe-views.ts` | source-verified | pass |
| Power alert live caller | `lowGeneratorReserveAlert` called by `get_power_status` and `observe-views.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status`, `get_power_status`.
- **Handler:** returns service observation, condition alerts, low-reserve alert.
- **Observation:** `buildObservation` merges automation notices with deadlines/enabling tools.

## Findings / now-fixed

- AF-02 (Medium): the "test-only callers" claim is refuted — doc correction only.
- Now-fixed: no phantom test-only count; status tools show due-service alerts.
