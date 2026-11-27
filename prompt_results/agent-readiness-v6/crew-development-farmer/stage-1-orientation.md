# Stage 1: Orientation

## Verdict

**Partially functional.** Hire market, worker performance and readiness views expose worker records; readiness is derived from state seams rather than hidden lookups.

## Public surface and trace

- **Public tool / action:** get_hire_market (*), get_worker_performance (*), manage_workforce action=gaps (M/A/E), observation readiness view
- **Exact schema / aliases:** workerId aliases worker_id; action/verb aliases; gaps action read-only.
- **Registration & availability predicate:** workforceToolEntries (tools/registry/workforce.ts), laborToolEntries, laborTrainingToolEntries, laborPerformanceToolEntries, delegationToolEntries.
- **Handler:** workforce registry gaps case; worker performance read handlers.
- **Engine mutation:** None on read.
- **Scheduler / Night caller:** advanceWorkerPerformanceNight/rollWorkerReliabilityNight/advanceDelegationNight (labor-system.ts:686-688).
- **Persisted state & invariants:** worker seams (specialty, spendLimitCents, duty); extendedSystems.standingDuties.
- **Observation / alert:** workerPerformance view includes moraleBand and resignationRisk (worker-performance.ts:353-354).
- **Ledger / NAV settlement:** No cash on read.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Five distinct registries, no duplicate name (source-verified). |
| Reachable | Employed-worker prerequisites (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Reads reflect seams (source-verified). |
| Observable | Scores and gaps visible (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| performance view exposes morale/resignation derived from crew-morale | source-verified | worker-performance.ts:353-354; crew-morale.ts:6, :13 |
| hire market pool derived from hireMarketPoolSize/hireSurgeMultiplier | source-verified | tools/registry/labor.ts:373, :558 |
| assertStandingDutiesState wired into invariants | source-verified | invariants.ts:78, :131 |

## Notes

No additional stage-specific notes.
