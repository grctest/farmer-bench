# Prompt: The livestock worker (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/workers-05-livestock-worker.md`, re-derived from
the current tree on **2026-12-30**. Source-first; prior reports and prompt notes are used only
as `historical` context. No `agent-readiness*`, `code-quality*`, sales or environmental audit
was used to establish current status.

## Verdict

**Partially functional** — the `livestock` worker is simulated end to end: the `livestock`
wage band (1600–2800c/hr), `milker`/`stockperson` specialties at minSkill 0.5, standing duties
with present/late/no_show attendance, 7-day bedding welfare, night-chore exposure, payroll,
morale, injury and observation are all wired to live engine callers. Two High defects remain in
the standing-duty care path: the Night completion applies care without charging the task cost
or checking cash (LW-01), and the care-task gate omits the `vet_assistant`/`livestock_safety`
certification, PPE and biosecurity requirements (LW-02).

No fixed-seed dispatcher probe was run, so this is a source verdict only and does **not** claim
runtime success.

- Technical support: **implemented; defect list non-empty** (see LW-01..LW-07).
- Economic result: **not re-probed**; no viability claim is made. LW-01 biases any season
  accounting that uses rostered health duties.

## Gate summary

| Gate | Result | Notes |
|---|---|---|
| Exposed | pass with caveat | one entry each for `hire_worker`, `manage_workforce`, `assign_task`, `pay_payroll`, `coach_worker`, `verify_task`, `delegate_work_order`; `roster` admits more care tasks than documented (LW-04) |
| Reachable | partial | wage band enforced on `hire_worker`; `get_hire_market` publishes asks above band (LW-07); night chores ignore installed lights (LW-05) |
| Executed | pass with caveat | dispatcher → handler → engine mutation chain lives; Night standing duty skips the cost/cash step (LW-01) |
| Effective | pass with caveat | care stamps, bedding penalty, mastitis pressure, health deltas, night fatigue are real; feed reserve can silently stay empty (LW-06) |
| Observable and recoverable | pass | `buildObservation().readiness` publishes role, specialty, skill, duty status, standing duties, bedding age, fatigue, night exposure, enabling tools |
| Settled and durable | partial | wages settle once + `pay_payroll`; ledger ledgered negatives; standing-duty supply costs are not settled (LW-01) |
| Repeatable and economical | not verified | no 365-day fixed-seed run; `run_round` can be repeated to burn cash (LW-03) |

## Findings summary

| Id | Severity | Finding |
|---|---|---|
| LW-01 | High | Night standing-duty completion skips `CARE_TASK_SPECS.costCents` and the cash gate |
| LW-02 | High | No `vet_assistant`/`livestock_safety` certification, PPE or biosecurity gate on the care duty path |
| LW-03 | Medium | `run_round` repeatable without a claim guard, charging cost each call |
| LW-04 | Medium | `roster` accepts care tasks beyond the documented standing-duty set |
| LW-05 | Medium | `night_work` exposure not gated by installed lights |
| LW-06 | Medium | Partial ration lot passes the feed prerequisite but silently credits nothing |
| LW-07 | Low | `get_hire_market` publishes wage asks above the role band |

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | read in the current tree on 2026-12-30 |
| `committed-artifact` | cited only as pointers |
| `historical` | prior report / prompt implementation notes (prior finding ids only) |
| `runtime-probed` | **none** |

## Report contents

- [verification.md](verification.md) — anchor table, files, what was and was not run
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive and
  negative regression scenarios
- Gate documents: [01-exposed.md](01-exposed.md), [02-reachable.md](02-reachable.md),
  [03-executed.md](03-executed.md), [04-effective.md](04-effective.md),
  [05-observable-recoverable.md](05-observable-recoverable.md),
  [06-settled-durable.md](06-settled-durable.md), [07-repeatable-economical.md](07-repeatable-economical.md)
- Stage documents (prompt section 3):
  [stage-01-identity-and-hire.md](stage-01-identity-and-hire.md),
  [stage-02-assignment-and-conditions.md](stage-02-assignment-and-conditions.md),
  [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md),
  [stage-04-scheduling-capacity-duties.md](stage-04-scheduling-capacity-duties.md),
  [stage-05-task-assignment-review-delegation.md](stage-05-task-assignment-review-delegation.md),
  [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md),
  [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md),
  [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md),
  [stage-09-duties-and-state-interactions.md](stage-09-duties-and-state-interactions.md),
  [stage-10-failure-modes.md](stage-10-failure-modes.md),
  [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md),
  [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

## Method

Started at `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), followed `providerVisibleTools`
through `exportToolSchemas` / `availableToolsForState` / `invokeTool`, then handler → engine
mutation → scheduler/Night → observation → ledger/scoring → invariants. Every anchor in the
prompt was resolved against the current tree (see `verification.md`). `lat.md/` was read first.
