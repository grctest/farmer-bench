# Stage 1 — Orientation

**Verdict: fully functional.** Candidate depth, wage asks, crew, skill, exposure and enabling tools are visible before the bloom peak.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | market reads use the same seeded pool as hiring; exposure reads worker hours/fatigue/PPE; performance reads seams | source-verified |
| Effective | pass | candidate skill/reliability/wage ask, peak phase, crew capacity, morale band and resignation risk are exposed | source-verified |
| Observable | pass | alerts name enabling tools | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: the six named reads.
- Engine read: `hireMarketPoolSize`, `hireMarketCandidate`, `hireSurgeMultiplier`, `workerPerformanceReport` (`worker-performance.ts:374`), `crewPayRampProjection` (`observe-alerts.ts:4343`), `reserveHoursForState` (`workforce.ts:910`), `capacityResourcesForState`.
- Persisted state: workers, seams, wages payable, reserve.
- Observation: crew, pay, ramp and injury alerts.

## Notes

The hire-market read and the hire handler share the seeded functions, so what the agent sees is what it can hire.
