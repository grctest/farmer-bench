# Stage 2 — Best and worst assignments and working conditions

**Stage verdict: Partially functional.** Skill gating, instruction scoring, no-show rolls and the 1.25×/1.5× chore multipliers are live for `assign_task`. However, the documented fatigue rule `5 × max(0, hours − 8)` is applied only by `updateWorkerDay`; the worker-bound chore path uses a generic `effectiveHours * 2`, and ordinary hands never receive the documented 12-point nightly recovery. Findings `FW-02`, `FW-09`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `assign_task` registered once (order 48.5); generated schema admits `kind`, `workerId`, `instructionText`, `instruction`, `hours`, `targetId`, `stopRule` (source-verified) |
| Reachable | PASS | Available only after an employed worker exists; worker employed/fatigue/injury checks precede planning (source-verified) |
| Executed | PASS | `planChore` returns a typed plan; handler persists task, audit and worker deltas (source-verified) |
| Effective | PARTIAL | Instruction clarity and ramp change hours/pay/quality; fatigue model diverges from spec (source-verified) |
| Observable + recoverable | PARTIAL | Vague orders emit `TASK_VAGUE` with reasons; recovery via `verify_task`/`rest_until_fit` (source-verified) |
| Settled + durable | PASS | Pay accrues to worker and settles once at Night (source-verified) |
| Repeatable + economical | FAIL | Fatigue is monotone for working hands, so repeated good assignments lead to permanent exclusion (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Field chore skill floors are 0.5 (scouting, harvest support, spray guard, parts, forage check); `scouting_transect` is critical | `src/farmbench/engine/task-assignments.ts:40-127` | source-verified |
| Skill gate returns `INSUFFICIENT_SKILL` before planning | `src/farmbench/engine/task-assignments.ts:709-719` | source-verified |
| Escalation contact required below 0.8 on night stock work | `src/farmbench/engine/task-assignments.ts:720-739` | source-verified |
| Vague instructions detected by length/target/stop-rule | `src/farmbench/engine/task-assignments.ts:311-378` | source-verified |
| Vague ×1.5, onboarding ×1.25, late ×0.75 applied to effective hours | `src/farmbench/engine/task-assignments.ts:788-798` | source-verified |
| Chore fatigue gain is `round(effectiveHours * 2)` | `src/farmbench/engine/task-assignments.ts:804` | source-verified |
| Chore handler applies that gain directly to `WorkerState.fatigue` | `src/farmbench/tools/registry/labor.ts:960-970` | source-verified |
| Documented fatigue rule lives in `updateWorkerDay` | `src/farmbench/engine/labor.ts:93-96` | source-verified |
| `updateWorkerDay` is called by Night crew pass with 0 hours (no recovery) | `src/farmbench/engine/labor-system.ts:734-740` | source-verified |
| Only −12 recovery site is the time-off branch | `src/farmbench/engine/labor-system.ts:713-725` | source-verified |
| `workerAvailable` blocks at fatigue ≥ 90 | `src/farmbench/engine/labor.ts:191-198` | source-verified |
| Night-work quality caps at fair without supervision | `src/farmbench/engine/task-assignments.ts:521-541` | source-verified |
| Design states field work min skill 0.5 and nightly recovery 12 | `lat.md/scheduler.md:31-35`, `plan-prompt/workers-04-field-worker.md:3` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `assign_task` (domain `labor`, action `assign`, phase `M/A/E`) at `src/farmbench/tools/registry/labor.ts:725-737`; generated schema keys from `src/farmbench/tools/input-schema-fallbacks.json` include `kind`, `task`, `workerId`, `worker_id`, `operatorId`, `hours`, `duration`, `instructionText`, `instruction`, `targetId`, `target_id`, `fieldId`, `stopRule`, `stop_rule`, `escalationContact`; closed validation via `validationSchemaFor` (`src/farmbench/tools/registry.ts:221-240`).
- **Registration / availability predicate.** Single entry at `src/farmbench/tools/registry/labor.ts:725`; `available` requires `externalLaborAllowed(state) && some(worker.employed)` at `:732-734`; dispatch phase gate via `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`).
- **Handler.** `assign_task.invoke` at `src/farmbench/tools/registry/labor.ts:737-1048`: validates kind, worker, employed/fatigue/injury, manager authority, calls `planChore` with `skillFactor: workerSkillFactor(...)`, then appends instruction audit + task assignment and mutates worker fatigue/pay/morale directly.
- **Engine mutation.** `planChore` at `src/farmbench/engine/task-assignments.ts:673-847` mutates nothing but returns the plan; `appendInstructionAudit` (`:628-640`), `appendTaskAssignment` (`:605-625`), `upsertWorkerSeam` (`:587-602`); worker deltas at `src/farmbench/tools/registry/labor.ts:960-979`.
- **Scheduler / Night caller.** `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:237-283`) closes overdue critical tasks and fails unreviewed critical work; `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:583-614`) advances performance and reliability; `createLaborSystem.run` (`:623-886`) recomputes fatigue/pay with `updateWorkerDay` and settles wages.
- **Persisted state + invariants.** `TaskAssignmentState`, `InstructionAuditState`, `WorkerSeamState` are foundation seams validated by `src/farmbench/engine/state/invariants-foundation.ts:42`; `progressHours <= requiredHours` and non-negative `wastedHours` are checked there (committed-artifact: `lat.md/invariants.md:13-18`). `appendTaskAssignment` rejects duplicate ids and out-of-range days.
- **Observation / alert.** `TASK_VAGUE`, `TASK_NO_SHOW`, `TASK_ASSIGNED` notices at `src/farmbench/tools/registry/labor.ts:979-994`; `vagueReasons` and `effectiveHours` echoed at `:1030-1047`; `reviewBacklog` in observation at `src/farmbench/engine/observe.ts:1839-1847`.
- **Ledger / NAV settlement.** Chore pay accrues to `payAccruedCents` (`:968`), moves to `labour.wagesPayableCents` at `src/farmbench/engine/labor-system.ts:865-869`, is paid by `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts:89-155`) and reaches NAV only through cash (`src/farmbench/engine/scoring.ts#computeNav`, committed-artifact).
- **Exact source symbols.** `planChore`, `TASK_KIND_SPECS`, `scoreTaskInstruction`, `VAGUE_HOURS_MULTIPLIER`, `ONBOARDING_HOURS_MULTIPLIER`, `rollTaskAttendance`, `assign_task.invoke`, `updateWorkerDay`, `workerAvailable`, `createLaborSystem`, `runNightDomainPasses`.
- **Evidence class.** All engine/tool claims are **source-verified**; the design-intent line is **committed-artifact**. No runtime probe.

## Consequence

Best assignments (specific, skilled, supervised) do produce higher quality and lower effective hours, and worst assignments (vague, sub-skill, >8h) do surcharge hours and pay. But the fatigue surcharge is charged at a different rate from the advertised formula and never recovered at night for ordinary hands, so a diligent field worker becomes permanently unavailable. See `FW-02`, `FW-09`.
