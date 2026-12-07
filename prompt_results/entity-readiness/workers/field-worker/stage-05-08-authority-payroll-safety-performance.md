# Field worker stages 5–8: authority, payroll, safety, performance

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 5 — Task assignment and review/delegation authority

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Chore binding | `planChore` (`task-assignments.ts:764-1006`) | source-verified |
| Work-order binding | `operatorQualifiedForOperation` (`scheduler/index.ts:278-392`) | source-verified |
| Delegation | `delegateWorkOrder` (`delegation.ts:668-758`) | source-verified |
| Review | `verifyTask` (`delegation.ts:226-417`) | source-verified |
| Foreman allowlist for chores | `assign_task:1175-1181`, `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:506-516`) | source-verified |
| Reject rollback | `planChore` returns `{ok:false}` before any state mutation; `delegateWorkOrder` returns original `state` | source-verified |

A rejected binding never consumes hours or produces a phantom completion: `planChore` is pure and returns an error before persistence, and `delegateWorkOrder` returns the unchanged state on every rejection. Scouting (`scouting_transect`) is not on the foreman allowlist, so it needs the owner; irrigation/fence-style chores (`water_round`, `fence_patrol`) are delegable.

**Verdict: fully functional.**

## Stage 6 — Payroll, morale and retention

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Field band wage | `labour.json:9-13`, hire clamp (`registry/labor.ts:432-484`) | source-verified |
| Overtime 1.5× | `planChore` (`task-assignments.ts:952-961`), `dailyLaborCycle` (`labor-system.ts:147-152`) | source-verified |
| Pay settles once | `settleWorkerPay` (`labor-system.ts:931-951`) | source-verified |
| Payroll penalty | `payrollPenaltyCents` (`labour-management.ts:776-789`) | source-verified |
| Comp premium | `workersCompPremiumCents` (`:792-797`) | source-verified |
| Morale / resignation | `moraleBand`/`resignationRisk` (`crew-morale.ts:6-16`) | source-verified |
| Ramp cost visible | effective hours inflated for same pay basis (`task-assignments.ts:934-938`) | source-verified |

A ramping, vaguely-instructed worker consumes 1.25× × 1.5× the hours for the same output, so a new worker costs more per unit of work than a trained one. Wages post once through `pay_payroll`.

**Verdict: fully functional.**

## Stage 7 — Safety, PPE and health

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Injury roll | `rollInjury` (`labor-system.ts:211-276`) | source-verified |
| Injured unavailable | `workerAvailable` (`labor.ts:451-463`) | source-verified |
| Fatigue ↑ injury risk | `ergonomicInjuryRate`/`safetyIncidentRate` (`labor-system.ts:231-255`) | source-verified |
| Nightly recovery only for survivors | recovery applied in the employed branch (`labor-system.ts:904-913`) | source-verified |
| Queued work recoverable | delegation/reassignment path | source-verified |

Injured field workers are removed from availability and their queued work can be reassigned. The 12-point recovery is applied in the ordinary employed path (not to absent/injured workers).

**Verdict: fully functional.**

## Stage 8 — Performance, coaching and autonomy

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Tier | `workerPerformanceTier` (`worker-performance.ts:41-49`) | source-verified |
| Coaching / warnings | `coachWorker` (`:132-160`), `warnWorker` (`:163-188`) | source-verified |
| Performance feeds skill grade | `planChore` passes `performance` to `gradeTaskWork` (`task-assignments.ts:982-1000`) | source-verified |
| Autonomy grant | `setAutonomyPolicy` (`worker-performance.ts:191-229`) | source-verified |
| Failed review recoverable | `verifyTask` re-open (`delegation.ts:299-364`) | source-verified |

Coaching/warnings persist `performanceScore`, which feeds work grading and `taskReviewScore`. Ramp status (from hire stamps) is distinct from performance (seam). Autonomy governs whether a foreman may verify the field worker's work; a failed review is recoverable.

**Verdict: fully functional.**
