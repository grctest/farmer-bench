# Stage 1 - Orientation (hire market, performance, gaps)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_hire_market`, `get_worker_performance`, `manage_workforce action=gaps` registered once. |
| Reachable | pass | Read-only (gaps is `M/A/E` but non-mutating). |
| Executed | pass | Handlers read `state.labour.workers`, `workerSeams` and performance records. |
| Effective | pass | Worker ids, roles, skills, certifications, spend limits, duties and scores are published from state; no hidden lookup needed. |
| Observable / recoverable | pass | Gaps name the missing role/skill and the training enabling tool. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Engine reads: `workerSkillFactor`, `performanceScore`, `delegationQuality`, `WORKER_SPECIALTIES`.
- Night caller: n/a.
- Persisted state: workers, seams, duties.
- Observation/alert: readiness view in `buildObservation`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
