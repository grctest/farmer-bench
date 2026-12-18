# Stage 8 - Performance, autonomy and supervision

Verdict: **Pass (source-supported)** for the hierarchy and foreman autonomy; runtime not re-probed. Owner-specific gap: supervision costs no owner hours.

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| The owner is the root reviewer | source-verified | `delegation.ts#orgChart` owner node; `verifyTask` treats `ORG_OWNER_ID` as unconditional reviewer (344, 363, 370); `delegationView` always lists the owner | Holds. |
| `setAutonomyPolicy` applies to hired staff | source-verified | `worker-performance.ts#setAutonomyPolicy` (198-240): `hasEmployedWorker` (122-128, `labour.workers` only) then requires an employed foreman; owner -> `UNKNOWN_WORKER` | Holds (owner excluded). |
| `workerPerformanceTier` is a pure band | source-verified | `worker-performance.ts#workerPerformanceTier` (42-50) | Holds. |
| `coachWorker`/`warnWorker` apply to hired staff | source-verified | 139-195 with `hasEmployedWorker`; bounded counts `MAX_COACHING_EVENTS=4`, `MAX_WARNINGS=6` | Holds. |
| Delegating review authority to a foreman does not transfer the owner's root role | source-verified | `verifyTask` foreman path requires `task.managerId === reviewerId`, `autoVerify`, score >= threshold (335-386); owner remains root in `orgChart` and can always review (a foreman override is stamped `ownerAudited: true`, 397) | Holds. |
| Worker performance and fatigue affect assignments through persisted state | source-verified | `workerAvailable` (fatigue/injury), `taskReviewScore` (performance-score fold, worker-performance 86-106), `workerSkillFactor` (performance), `nightAutoVerify` (474-492) | Holds for hands. |
| Owner performance is modelled | source-verified | No owner performance seam; `workerSkillFactor` neutral; `taskReviewScore` uses the farm-wide record for owner-managed tasks (96-104) | Not modelled. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` (`registry/labor-performance.ts`), `verify_task` | Single registration each | Exposed |
| Availability predicate | employed-worker checks; hired-only gates | Owner excluded | Correct |
| Handler | `worker-performance.ts`; `delegation.ts#verifyTask` | Bounded writes | Executed |
| Engine mutation | `workerSeams.performanceScore/coachingCount/warningCount/reviewThreshold/autoVerify`; `taskAssignments.reviewState` | Persisted | Executed |
| Scheduler/Night caller | `advanceWorkerPerformanceNight` (`runNightDomainPasses` 530), `advanceDelegationNight` (528, 649) | Night settlement | Executed |
| Persisted state/invariants | `assertDelegationState`; task status/review whitelists (685-696) | Durable | Holds |
| Observation | `delegationPolicyObservations` (521-576); `reviewBacklog` (observe 4642-4649) | Preview matches Night authority | Observable |
| Ledger/NAV | no posting; rankability reads `delegatedReview` telemetry (`runner/rankability.ts`) | No owner wage | Settled |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- No High/Medium finding in this stage. Owner supervision being free of hours/fatigue is recorded under Stage 5 notes and OWN-03 (cap) rather than a separate id.
