# Stage 1: Orientation

Whether worker ids, roles, skills, certifications, spend limits, duties, quality, reliability and review discipline are visible without hidden-state lookups.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_hire_market`, `get_worker_performance`, `manage_workforce action=gaps` (`tools/registry/workforce.ts:183-200`), observation readiness view. |
| Reachable | Verified | Labor domain reads; `gaps` needs no employed worker. |
| Executed | Verified (symbol) | `standingDutyAlerts`, `workerPerformanceReport` (`engine/worker-performance.ts:330-365`). |
| Effective | Verified | Reads the same `workerSeams`, `standingDuties`, `labour.workers` the mutations write. |
| Observable | Verified | Gaps returns duties, completion count and overdue ids; performance returns score, tier, morale band, resignation risk, counts, reliability. |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: `get_hire_market`, `get_worker_performance`, `manage_workforce action=gaps`.
- Registration/availability: labor domain, `M/A/E`/`*`.
- Handler: workforce `gaps` branch; performance report.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `labour.workers`, `workerSeams`, `standingDuties`.
- Observation/alert: `rosters:<duty>` overdue alerts.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/worker-performance.ts#workerPerformanceReport`.
- Evidence class: source-verified.

## Verdict

Fully functional. The read surface exposes the persisted worker record without hidden lookups.
