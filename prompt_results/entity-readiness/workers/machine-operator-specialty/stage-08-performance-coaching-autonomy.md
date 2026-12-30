# Performance, coaching and autonomy.

## Scope

Verify the operator's performance feeds `reliabilityScoreFor` and skill progression, that coaching raises skill measurably, and that the operator executes within the autonomy the standing duty and work order grant. Check that the agent can see a performance score and a next enabling action (retrain, reassign, replace, service the machine), and that a high-skill operator avoids or reduces the losses a low-skill one incurs.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `tools/registry/labor-performance.ts#coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | source-verified | Pass |
| Reachable | `coachWorker` requires at least one reviewed task for the worker | source-verified | Pass |
| Executed | `advanceWorkerPerformanceNight` folds verified tasks into rolling `performanceScore` | source-verified | Pass |
| Effective | `workerSkillFactor` consumes seam `performanceScore`; `delegationQuality`; `setAutonomyPolicy` gates auto-verify | source-verified | Pass |
| Observable | `get_worker_performance` publishes score, review discipline, `delegationQuality` | source-verified | Pass |
| Settled | performance seam persists; `delegationQuality` feeds conduct profile | source-verified | Pass |

## Trace

- `advanceWorkerPerformanceNight` scores each finished task once, using persisted
  `workQuality` from `gradeTaskWork` for unreviewed work.
- `coachWorker`/`warnWorker` move the bounded score; a foreman's
  `setAutonomyPolicy` review threshold is consulted by `advanceDelegationNight`
  before failing critical unreviewed work.
- Three separate numbers stay separate: `reliabilityScoreFor` (attendance),
  `performanceScore` (work quality), `delegationQuality` (review discipline).
- **Gap (F-01):** high-skill operators do not reduce breakdown risk; they only
  improve harvest lot value.
- **Gap (F-07):** reliability does not respond to work-order attendance.

## Outcome

**Partial.** Performance/coaching scoring is wired; skill is not reflected in
breakdown risk.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
