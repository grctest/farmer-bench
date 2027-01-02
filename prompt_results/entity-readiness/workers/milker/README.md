# The milker — FarmBench individual-entity audit

Audit of the `milker` production specialty (`WORKER_SPECIALTIES.milker`, label
"Milking and parlor care", `minSkill 0.5`) for
`prompts/plan-prompt/workers-07-milker.md`.

Re-derived from the current source tree on 2026-12-30. No fixed-seed public
dispatcher probe was authorised or run, so no claim below is `runtime-probed`.

## Verdict

**Implemented and verified** for MILK-01 to MILK-08, MILK-10, MILK-11 and
MILK-12 by `tests/unit/entity-readiness/workers-milker-implementation.test.ts`
(16 tests, all pass) plus the existing acceptance suite
(`workers-milker.test.ts`, 23 tests). **MILK-09 is Blocked**: its proposed
cumulative `parlorSessionCows` counter contradicts the committed NEW-01
session-release contract and would make a 6-stall parlour unable to milk more
than six cows per day (exact failing commands and tests are recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status)).

- **Technical support:** all audited gaps are now wired except the blocked
  `PARLOR_BUSY` accumulation:
  - the specialty is mirrored on `WorkerState` and read through
    `workerSpecialtyFor`;
  - `milking` is refused on the phantom `start_work_order`/`assign_task`
    paths and routed to `manage_livestock collect`;
  - the standing-duty `milking` task carries the 0.5 skill floor and `milker`
    specialty;
  - the observation points at `manage_workforce action=specialty` /
    `train_worker` / `hire_worker` / `rest_worker`;
  - `milkingQueued` raises an alert and clears on assignment;
  - a settled milking session feeds performance/coaching;
  - parlour work accrues fatigue and sets the animal-handling injury floor;
  - the owner's milking hours and skill factor are charged;
  - milking overtime uses the published multiplier;
  - the stall capacity/`animalIds` draw is bounded per selected cow.
- **Economic result:** not re-probed. No fixed-seed 365-day season was run, so
  milker profitability is not established and must not be inferred from the
  scripted reference or one seed. The settlement model (day wage once per
  herd-day, overtime where the day exceeds the shift) is unchanged and its
  wave-8/9 tests remain green.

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
