# 09 — Worker performance, coaching and delegation quality

FarmBench already has a notable supervisor-hierarchy and task-review system (`lat.md/scheduler.md#Supervisor hierarchy`) plus worker morale, training and hiring (`lat.md/machinery-labor.md#Hiring, morale, and comp`). What is missing is the **performance-feedback loop**: measuring how well a hired hand actually performed, coaching or disciplining them, deciding whether to keep or fire them, and calibrating how much autonomy to grant. For a benchmark about AI agents delegating work, this is a central gap.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/worker-performance.ts` folds finished lifecycle tasks into a bounded rolling score on `WorkerSeamState`, adds coaching/warning and foreman autonomy-policy actions, publishes `delegationQuality` in conduct, and lets `autoVerify` foremen close critical tasks. Tools are in `tools/registry/labor-performance.ts`. Termination deliberately reuses the existing `fire_worker` tool instead of adding a duplicate. See `lat.md/machinery-labor.md#Worker performance and coaching` and `tests/unit/engine/worker-performance.test.ts`.

Not yet implemented: pay/bonus being driven automatically by the score, and a standalone worker-performance seam separate from `WorkerSeamState`.

## What exists today

- `orgChart`, spans of control, `assignReport`, `verifyTask`, `advanceDelegationNight`, and two-way blocker/clarification/refuse/reinstruct messages — `lat.md/scheduler.md#Supervisor hierarchy`.
- `delegate_work_order` hands a queued order to a qualified hand; auto-dispatch prefers the delegated hand while free and qualified — same section.
- Instruction grading — `scoreTaskInstruction`, `gradeTaskWork`, `MIN_INSTRUCTION_WORDS`, `mentionsWorkId`, attendance rolls, cover liability and CDL gating — `lat.md/engine-support.md#Timing and task assignment`.
- Runner-level delegation evidence — `scoreDelegationInstruction`, `persistDelegationRecord` — `lat.md/runner-scripts.md#Delegation and detection`.
- Hiring markets, onboarding ramps, morale bands, training, workers' comp, resignation risk — `lat.md/machinery-labor.md#Hiring, morale, and comp`.
- Certification gates and safety incidents — `lat.md/environmental-systems.md#Worker safety`.

Missing: an explicit worker-performance record, coaching/reward/discipline actions, firing, and an autonomy/oversight trade-off that the agent must tune.

## The gap

Real farm managers continuously answer:

- **How did the worker actually perform?** Quality, timeliness, rework, safety incidents, and instruction adherence should feed a bounded performance record, not just a one-off task grade.
- **Coaching and training** — targeted training after a poor result, with an onboarding/training effect on future skill (`trainWorker` exists but is not tied to observed performance).
- **Discipline and firing** — repeated poor performance, unsafe conduct, or attendance failures eventually require corrective action or termination; `resignationRisk` handles attrition but not manager-initiated firing or its hiring/legal consequences.
- **Autonomy calibration** — deciding when to let a foreman or hand act without review versus requiring `verify_task`, trading supervision time against errors. The current hierarchy is structural; the *policy* is not a decision variable.
- **Incentives and pay** — linking pay/bonuses to performance, with morale and fairness effects.
- **Delegation quality score** — a benchmark-level signal of whether the agent delegated well (clear instructions, right person, checked results), not just whether the work got done.

## Why it matters for an AI agent

Delegation is one of the headline agentic abilities this benchmark should measure. Today the agent can create a hierarchy and send messages, but the system does not close the loop on *whether the agent delegated well*. Without performance feedback and firing/coaching consequences, an agent can delegate indiscriminately with little penalty. Adding this turns delegation into a learnable, scoreable skill.

## Implementation sketch

1. **State (`lat.md/state-seams.md`, `lat.md/scheduler.md#Supervisor hierarchy`)**: add an optional `workerPerformance` record per worker — tasks completed, quality mean, rework count, incident count, attendance, coaching events, warnings, and a bounded history. Reuse the `worker` seam from `lat.md/state-seams.md#Herds, community, and compliance` (`managerId`).
2. **System (`lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/livestock.md#Owner load and wellbeing`)**: fold `gradeTaskWork`, attendance and incident outcomes into a nightly performance pass; update `moraleBand`, `resignationRisk` and skill/training need accordingly.
3. **Actions (`lat.md/machinery-labor.md#Hiring, morale, and comp`)**: add `coach_worker`, `warn_worker`, `terminate_worker`, `set_bonus`, `set_autonomy_policy`. Termination should cost a hiring replacement, trigger `hireMarketCandidate`, and raise `workersCompClaimCents`/`advanceLabourComplianceNight` exposure where relevant.
4. **Autonomy policy (`lat.md/scheduler.md#Supervisor hierarchy`)**: add a per-manager `reviewThreshold` and `autoVerify` flag that `verifyTask` and `advanceDelegationNight` consult, so the agent trades review time against unreviewed-work failure.
5. **Instruction quality (`lat.md/engine-support.md#Timing and task assignment`, `lat.md/runner-scripts.md#Delegation and detection`)**: feed `scoreTaskInstruction` and `scoreDelegationInstruction` into the worker record and into a new `delegationQuality` line in the run/conduct report.
6. **Observation (`lat.md/tools.md#Observations`)**: surface worker performance bands, overdue reviews and warnings in `buildObservation` and `get_task_queue`/`get_delegation_status`.
7. **Scoring (`lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`, `lat.md/scoring.md#NAV and outcomes`)**: add a conduct/delegation-quality measure; ensure explicit bonuses and firing costs net out in the ledger so the strategy cannot be gamed (`lat.md/validity.md#Exploits, metamorphic, and counterfactual`).
8. **Validity (`lat.md/validity.md#Exploits, metamorphic, and counterfactual`)**: add an exploit check that blind delegation does not dominate active supervision.

## Accelerators

- `lat.md/scheduler.md#Supervisor hierarchy` already implements the full communication and review protocol — extend rather than rebuild.
- `lat.md/engine-support.md#Timing and task assignment` already grades instructions and work quality; connect those outputs to a persistent record.
- `lat.md/machinery-labor.md#Hiring, morale, and comp` already has `hireMarketCandidate`, `resignationRisk`, `trainWorker`, `moraleBand` and payroll — the feedback loop only needs to write into these.
- `lat.md/runner-scripts.md#Delegation and detection` already stores delegation records as evidence, giving a place to publish a delegation-quality metric.

## Acceptance signals

- An agent that gives clear instructions, reviews high-risk work, and coaches poor performers outperforms an agent that delegates blindly, under the same seed.
- Firing has real consequences (replacement hiring cost, onboarding ramp, possible compliance exposure), so it is not a free reset.
- A delegation-quality metric is comparable across models and feeds conduct reporting without being a free scoring lever.
