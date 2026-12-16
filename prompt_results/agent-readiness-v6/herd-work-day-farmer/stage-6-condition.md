# Stage 6 - Condition follow-through

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `track_condition mode=start|stop`, `get_welfare_report`, `manage_livestock {inspect, reserves, feed}`, `get_herd_status` registered. |
| Reachable | pass | Requires a herd; tracking is bounded. |
| Executed | pass | `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` is called in `livestock-tick-helpers.ts:292` and `livestock-cohorts.ts:361`; `#bcsTrend` reads bounded score history; `src/farmbench/engine/livestock-reserves.ts#conditionDrift` runs in the herd tick. |
| Effective | pass | Condition changes affect welfare and sale value; `feedHazardTrigger` feeds the hazard notice via `advanceHerdForTick` (resolved HW-04).
| Observable / recoverable | pass | BCS, trend and hazard rows are published in status/alerts.
| Settled / durable | pass | History is bounded and persists.
| Repeatable / economical | pass | Repeated sessions append to the bounded history.

## Trace

- Engine: `bodyConditionScore`, `bcsTrend`, `feedHazardTrigger`, `conditionDrift`, `advanceHerdForTick`.
- Night caller: livestock tick.
- Persisted state: herd condition and BCS history.
- Observation/alert: welfare report.
- Ledger/NAV: sale value from condition.
- Exact symbols as above.

## Notes

No defect found; helpers have production callers.
