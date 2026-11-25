# Stage 5 — Task lifecycle

## Intended behavior

Delegated chores can be assigned, blocked, clarified, refused, re-instructed, reviewed, and settled at Night. Terminal tasks cannot be re-reviewed; critical unreviewed work fails closed; foremen can apply a review floor. Design references: `lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/machinery-labor.md#Worker performance and coaching`, and `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`.

## Exposure, reachability, and discovery

- **[R]** `assign_task`, `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `get_task_queue`, and `get_delegation_status` are registered.
- **[R]** Write tools are hidden before hiring and return `NO_CREW`; read tools remain available.
- **[R/S]** `get_task_queue` reports status, assignment/manager, progress, and review state and shares `delegationView` with `get_delegation_status`.
- **[S]** Generated schemas have 418–422 properties and no required fields/outcome enums; see V5-M8.

## Two-way communication and re-instruction

- **[R]** Blocker, clarification, refusal, and re-instruction calls all returned `OK` and mutated the ticket.
- **[R]** Re-instruction changed a refused task back to `accepted` and cleared blockers/clarification.
- **[S]** `src/farmbench/engine/delegation.ts#reinstructTask` writes a new instruction audit and repoints `instructionAuditId`, but does not update task wording, required/effective hours, pay, fatigue, or `workQuality`. The replacement is audited, not re-planned (V5-M5).
- **[S]** `patchTask` only requires a defined status, so blocker/clarification/refusal can mutate terminal tickets. A directly verified task could be changed to `refused` (V5-M4).

## Review authority and terminal guards

- **[R]** A foreman successfully reviewed a task explicitly assigned with `managerId` set to that foreman.
- **[R]** An owner-issued task for that foreman's direct report returned `NOT_TASK_MANAGER` when the foreman tried to review it.
- **[S]** `src/farmbench/tools/registry/labor.ts#assign_task` computes a standing `supervisorId` for work grading but stores the caller-supplied `managerId` on the ticket. `verifyTask` authorizes against the ticket manager, not the worker's standing manager (V5-H1).
- **[R]** Re-reviewing a verified task returned `TASK_NOT_REVIEWABLE`; `reinstruct_task` also rejected terminal done/verified/failed tasks.
- **[S]** `verifyTask` treats `done`, `verified`, `failed`, and `refused` as terminal, but `refuseTask` does not enforce the same terminal rule.

## Night fail-closed and autonomy

- **[R]** With `reviewThreshold: 0` and `autoVerify: true`, an unreviewed critical `ditch_mowing` task became `verified/reviewed_ok` at Night.
- **[R]** With threshold `0.9`, the same task became `failed`, withheld 4,000 cents, and exposed `failedReviewTaskIds`/`reviewWithheldCents` through `get_worker_performance`.
- **[S]** `src/farmbench/engine/delegation.ts#advanceDelegationNight` uses `taskReviewScore`, which combines prior delegation quality and the assigned worker's performance score.
- **[R]** Critical backlog was visible in `buildObservation().reviewBacklog` and as `crew:review_backlog`.

## Withheld-pay dead end — V5-H2

- **[R]** After the strict critical failure, `verify_task` returned `TASK_NOT_REVIEWABLE`.
- **[R/S]** `src/farmbench/engine/labor.ts#settleWorkerPay` moves withheld cents to `withheldPayCents`; `pay_payroll` only pays `wagesPayableCents` and reports the withheld total. No tool adds withheld pay back to payable.
- **[S]** The notice says `verify_task` releases the hold, but the failed task is terminal and cannot be verified. This is a permanent wage-loss path unless state is edited outside the public surface.

## Reflection and observability

- **[R]** Three informational reflection reads left `roundsUsed: 0`, `roundsLeft: 3`, and reflection open.
- **[T]** `tests/unit/w3-runner.test.ts` specifically passed `NEW-V3-2: three informational reflection reads do not close reflection`.
- **[R]** Terminal tasks are excluded from ordinary observation work orders, while lifecycle tasks remain visible through the queue/status tools.

## Capacity, economics, and long-horizon behavior

- **[S]** `assign_task` immediately records requested/effective hours, pay, fatigue, and work quality. It is a one-off chore model, not a multi-phase progress simulation.
- **[R]** The full-year run completed 52 weekly `fence_patrol` tasks, all reviewed, and published `delegationQualityPct: 100`.
- **[E]** Performance scoring handled nine same-day tasks, then skipped task 10 because `lastScoredTaskId` uses lexicographic ordering (V5-M6).
- **[E]** The 121st task assignment threw `task assignment bound exceeded`; the public dispatcher would classify that raw `RangeError` as a harness fault (V5-H7).
- **[S]** Withheld wages become a NAV liability only if they remain in payable; current code removes them from payable and leaves only a worker-seam counter, so the economic treatment is also wrong.

## Exact fixes

1. `src/farmbench/tools/registry/labor.ts#assign_task`: store `supervisorId ?? managerId` as the ticket manager, or make `verifyTask` authorize the worker's standing foreman.
2. `src/farmbench/engine/delegation.ts#verifyTask` / `reinstructTask` / `refuseTask`: centralize terminal transition rules; permit an explicit authorized remediation path rather than contradictory terminal behavior.
3. `src/farmbench/engine/labor.ts#settleWorkerPay` plus payroll tools: add a public release/remediation action that moves withheld pay into payable after an authorized review, or keep it payable until released.
4. `src/farmbench/engine/delegation.ts#reinstructTask`: re-run chore planning and update hours/pay/fatigue/quality or explicitly model re-instruction as advisory only.
5. `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`: use numeric sequence/creation order or an explicit scored marker.
6. `src/farmbench/engine/task-assignments.ts#appendTaskAssignment`: replace the raw cap exception with a typed `RECORD_CAP_EXCEEDED` result and a retention/archive policy.

## Verdict

**PARTIAL.** Communication, review, Night fail-closed, autonomy, and reflection reads work. Review ownership, permanent withheld pay, terminal mutation, non-replanned re-instruction, and task-cap/performance-cursor defects prevent a fully reliable lifecycle.
