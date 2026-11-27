# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Market reads | get_hire_market | labor.ts:887; M/A/E; single registration | `hireMarketCandidate` over seeded week/phase | n/a | no mutation | pool depth, wage ask | n/a | laborToolEntries | source-verified |
| Crew and capacity reads | get_worker_performance, get_action_capacity | labor-performance.ts, scheduler.ts:176 | `workerPerformanceReport`, `capacityResourcesForState` | n/a | derived from payroll state | crewHint when no hands | n/a | laborPerformanceToolEntries, schedulerToolEntries | source-verified |
| Payroll and obligation reads | get_upcoming_obligations | finance.ts:805 | `upcomingObligationItems` | Night finance | payable wall | high-severity alert if payables > cash | n/a | financeToolEntries | source-verified |
| Owner availability | get_observation | observe.ts:0 | `ownerExposureHazard`, `isOwnerUnavailable` | Night labour pass | blockedCapabilities | owner view with alternatives | n/a | buildObservation, isOwnerUnavailable | source-verified |

## Complete source trace

`get_hire_market` is a single labor entry that exposes the seeded pool; `get_worker_performance` and `get_action_capacity` share the same payroll/crew derivation through `capacityResourcesForState`. `get_upcoming_obligations` publishes the seven-day payable wall and `buildObservation` repeats it, so payroll due state is visible without a hidden tool. Owner unavailability is published with `assign_task`/`delegate_work_order`/`hire_worker` alternatives (`lat.md/community-welfare.md`).

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
