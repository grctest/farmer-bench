# Stages 7-8: safety/health and performance/autonomy

Covers section-3 stages 7 (safety, PPE, health) and 8 (performance, coaching, autonomy) for the
`livestock` worker.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 | (passive) injury roll | n/a | `rollInjury` in Night labor pass | sets `WorkerState.injury` | `createLaborSystem` Night | `injury`, `illness` | `WORKER_INJURY` notice | comp claim to `insurance`/cash | `labor-system.ts:212-276`, `:799-834` | source-verified |
| 7 | availability gate | dispatcher / tools | `workerAvailable` | none | binding checks | `injury`/`illness`/`timeOffDays`/fatigue | rejection data | n/a | `labor.ts:452-463` | source-verified |
| 7 | PPE gate | animal-care / husbandry | `ppeStatus` used by `rollInjury` | ppe factor lowers injury risk | Night | ppe stock | notices | PPE purchase | `labor-system.ts:228-235` | source-verified |
| 8 | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | labor-performance entries | `coachWorker`, `warnWorker`, `setAutonomyPolicy` | seam performance, warnings, autonomy flags | `advanceWorkerPerformanceNight` | `workerSeams` | performance report | feedback step only | `worker-performance.ts:132-232` | source-verified |
| 8 | `verify_task` review | delegation entry | `verifyTask` | review state, wage hold/release | Night quality pass | `reviewState`, `withheldPayCents` | task queue | release at payroll | `delegation.ts:226-...`, `labor.ts:351-393` | source-verified |

## Trace notes

- **Injury is real and gates availability.** The Night pass rolls ergonomic and safety injuries
  from hours, fatigue, PPE and certification (`labor-system.ts:212-276`), stores them on the
  worker and posts a workers-comp claim to the ledger (`:986-1030`). `workerAvailable` refuses an
  injured or ill worker (`labor.ts:452-463`), and the scheduler's `operatorQualifiedForOperation`
  calls it (`scheduler/index.ts:312`). Injury days decrement each Night (`labor-system.ts:683-698`),
  so an injured hand is recoverable.
- **Night work interacts with fatigue and injury.** Night chores raise fatigue
  (`labor-system.ts:897-916`) and higher fatigue raises injury odds (`:230-254`). This interaction
  is real, but the exposure counter is not cleared (LW-01), so the fatigue debit compounds.
- **Performance feeds review and quality.** `workerSkillFactor` blends skill, performance and
  fatigue (`workforce.ts:1127-1146`); `taskReviewScore` and the Night performance pass use the
  same seam (`worker-performance.ts:85-130`, `:232-...`). Autonomy policy governs foreman review
  (`delegation.ts:251-258`, `:322-338`), and a failed critical review withholds wages until
  `verify_task` re-opens it (`labor.ts:351-393`, `delegation.ts:299`).
- **Late/no-show feed performance.** Attendance outcomes lower reliability (`workforce.ts:719-745`,
  `task-assignments.ts:489-525`), which feeds no-show odds and review.

## Stage verdicts

- Stage 7: **Partially functional** (injury/PPE/comp are real; night-work fatigue recovery defect
  LW-01).
- Stage 8: **Fully functional** (source-verified performance, coaching, warnings, autonomy and
  recoverable failed review).
