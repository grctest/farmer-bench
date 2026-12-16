# Stage 1 — Orientation

**Verdict: fully functional.** Pool depth, candidates, crew slots, fatigue/morale, payroll due state and obligations are observable before hiring.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_hire_market`, `get_observation`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | market reads use the same seeded pool functions as hiring; performance report builds from worker state | source-verified |
| Effective | pass | candidate skill/reliability/wage ask, pool size, crew capacity, morale band, resignation risk, wages payable and due day are exposed | source-verified |
| Observable | pass | observation alerts carry enabling tools (`noticeEnablingTool`) | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_hire_market` (`laborPerformanceToolEntries`/`laborToolEntries`), `get_worker_performance` (`registry/labor-performance.ts`), `get_action_capacity`, `get_upcoming_obligations`.
- Engine read: `hireMarketPoolSize`, `hireMarketCandidate`, `workerPerformanceReport` (`worker-performance.ts:374-392`), `moraleBand`, `resignationRisk`, `capacityResourcesForState`.
- Persisted state: `labour.workers`, `workerSeams`, `wagesPayableCents`, `payrollDueDay/YearIndex/OverdueDays`, `labourReserve`.
- Observation: `buildObservation`, `observe-alerts.ts#noticeEnablingTool`.
- Ledger/NAV: none.

## Notes

No hidden status tool is needed: every payroll/retention fact named by the prompt is in the performance report or observation. The one thing not visible is that caller `seasonPhase` changes the market quote (SH-3).
