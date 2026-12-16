# Stage 1 - Orientation (wildlife status, field status, observation)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_wildlife_status`, `get_field_status`, `get_observation` registered once. |
| Reachable | pass | Read-only. |
| Executed | pass | Status reads `observedWildlifePressureStatus`, fresh observations, controls and alerts from persisted field state. |
| Effective | pass | Stale observations report null pressure with age and confidence (`wildlifeObservationConfidencePct`) instead of stale values (`freshWildlifeObservation` backs the read - resolved stale-status concern). |
| Observable / recoverable | pass | Alerts name the scouting/control enabling tool. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Engine reads: `observedWildlifePressureStatus`, `freshWildlifeObservation`, `wildlifeAlerts`, `controlEfficacy`.
- Persisted state: `field.wildlife`.
- Observation/alert: `buildObservation`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
