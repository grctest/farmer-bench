# Stage 1 - Orientation (sessions, resistance, fridge, condition)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_herd_work action=status`, `get_herd_status`, `get_welfare_report`, `track_condition` each registered once. |
| Reachable | pass | Read-only (`track_condition` is `M/A/E` for start/stop). |
| Executed | pass | Status reads `herdWorkFor(state)`: sessions, drench resistance, last product, fridge temp/excursions, vaccine efficacy. |
| Effective | pass | Weights, condition and drench history come from persisted herd fields, not constants. |
| Observable / recoverable | pass | Status names the next session or enabling tool; `herdWorkAlerts` lists due work and fridge excursions. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Registration: `herdWorkToolEntries`, livestock registry, observe.
- Engine reads: `herdWorkFor`, `herdWorkAlerts`, `vaccineEfficacy`, `bodyConditionScore`, `bcsTrend`.
- Night caller: n/a.
- Persisted state: `extendedSystems.herdWork`.
- Observation/alert: herd work alerts.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
