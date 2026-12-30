# The milker — FarmBench individual-entity audit

Audit of the `milker` production specialty (`WORKER_SPECIALTIES.milker`, label
"Milking and parlor care", `minSkill 0.5`) for
`prompts/plan-prompt/workers-07-milker.md`.

Re-derived from the current source tree on 2026-12-30. No fixed-seed public
dispatcher probe was authorised or run, so no claim below is `runtime-probed`.

## Verdict

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support:** the specialty identity, the 0.5 skill floor,
  `manage_workforce` assignment, `SPECIALTY_FOR_OPERATION.milking`, the parlor
  collect gates (parlor/robot prerequisite, stall cap, tank temperature, SCC,
  withdrawal, antibiotic screen, calibration), the 2×/3× crew hours and per-phase
  milk accrual, worker wage/ledger settlement and the observation surfaces are
  all real and wired. Two stages are not functional:
  1. **Task assignment / delegation / review (stage 5):** there is no reachable
     work-order or delegation path for milking (`assign_task kind=milking` is
     refused before the specialty branch; no tool creates a milking work order;
     `start_work_order operation=milking` mints a phantom field order), and the
     milking result has no owner/foreman review step.
  2. **Performance / coaching (stage 8):** the milking loop produces no task
     ticket, so `coachWorker`/`warnWorker` cannot be reached and the rolling
     performance score never reflects milking outcomes.
  The remaining findings are partial mechanics / material agent friction
  (stall-hours still vacuous, fatigue/injury inert at a 2× load, one wrong
  enabling-tool pointer, a dead task-kind entry, an unguarded `PARLOR_BUSY`
  gate).
- **Economic result:** not re-probed. No fixed-seed 365-day season was run, so
  milker profitability is not established and must not be inferred from the
  scripted reference or one seed.

## Findings

| Id | Severity | Title |
|---|---|---|
| MILK-01 | Medium | Parlor stall capacity and `animalIds` do not bound the collected milk volume; any subset drains the whole herd bucket |
| MILK-02 | Medium | Specialty lives only on `WorkerSeamState`, never on `WorkerState` (prior open caveat MILK-01) |
| MILK-03 | Medium | No reachable work-order / delegation / review path for milking; dead task-kind map; phantom `start_work_order` milking order |
| MILK-04 | Medium | Standing-duty `milking` care task bypasses the specialty and the 0.5 skill floor |
| MILK-05 | Medium | Observation `parlourCrew.enablingTool` names `delegate_work_order` instead of `manage_workforce action=specialty` |
| MILK-06 | Medium | `milkingQueued` has no consumer or alert |
| MILK-07 | Medium | Performance/coaching loop inert for a pure milker |
| MILK-08 | Medium | Fatigue and injury inert for a normal parlour load |
| MILK-09 | Medium | `PARLOR_BUSY` is unreachable (`parlorSessionCows` always written 0) |
| MILK-10 | Low | Owner milking bypasses owner hours and gets the maximum quality factor |
| MILK-11 | Low | Full-day wage charged on the first session; overtime never applied to milking |
| MILK-12 | Low | `runNightDomainPasses` and `rollInjury` are unexported |

Full details with fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes used

- `source-verified` — read from the current `src/` / `lat.md/` tree in this pass.
- `committed-artifact` — read from committed tests (`tests/unit/entity-readiness/workers-milker.test.ts`).
- `historical` — recorded in the audit prompt's post-remediation notes.
- `runtime-probed` — none.

## Report contents

Gate-class documents (section 3 gate ladder):

- [01-exposed.md](01-exposed.md)
- [02-reachable.md](02-reachable.md)
- [03-executed.md](03-executed.md)
- [04-effective.md](04-effective.md)
- [05-observable-recoverable.md](05-observable-recoverable.md)
- [06-settled-durable.md](06-settled-durable.md)
- [07-repeatable-economical.md](07-repeatable-economical.md)

Section 3 stage documents:

- [stage-01-identity-and-assignment.md](stage-01-identity-and-assignment.md) — specialty definition, `manage_workforce`, seam, `SPECIALTY_FOR_OPERATION`
- [stage-02-assignment-and-conditions.md](stage-02-assignment-and-conditions.md) — best/worst assignment, skill floor, fatigue
- [stage-03-skills-certs-training.md](stage-03-skills-certs-training.md) — `workerSkillFactor`, training, exams, no milker wage band
- [stage-04-scheduling-capacity-cadence.md](stage-04-scheduling-capacity-cadence.md) — crew hours, 2–3× cadence, missed milkings
- [stage-05-task-assignment-review-delegation.md](stage-05-task-assignment-review-delegation.md) — task kinds, delegation, review authority
- [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md) — settlement, penalties, comp, morale, quit
- [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md) — injury, SCC/mastitis, tank temperature, withdrawal
- [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) — performance tiers, coaching, autonomy policy
- [stage-09-duties-and-state-interactions.md](stage-09-duties-and-state-interactions.md) — milk yield, tank, quality, machine capacity, observation
- [stage-10-failure-modes.md](stage-10-failure-modes.md) — no-show, injury, quit, failed review, gate rejections
- [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md) — observation fields and next enabling tool
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) — wage/revenue/quality reconciliation, persistence, repeatability

Supporting documents:

- [verification.md](verification.md) — method, anchors, environment, what was and was not run
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios

## Method

Every claim was traced from `TOOL_REGISTRY` through
`providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
`validateToolArgs`/`normalizeToolArgKeys` and `invokeTool`, then handler → engine
mutation → scheduler/Night → observation → ledger/scoring → invariants. No
`bun test`, no full check chain and no live model provider were run. No source,
test, catalog, config or `lat.md/` file was modified.
