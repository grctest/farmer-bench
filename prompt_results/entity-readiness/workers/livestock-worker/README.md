# Prompt: The livestock worker (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/workers-05-livestock-worker.md`, re-derived from
the current tree on **2026-12-30**. Source-first; prior reports and prompt notes are used only
as `historical` context. No `agent-readiness*`, `code-quality*`, sales or environmental audit
was used to establish current status.

## Verdict

**Implemented and verified (2027-01-02)** — every finding raised by the 2026-12-30 audit
(LW-01..LW-07) is now enforced in the engine/tool surface and covered by targeted regression
tests in `tests/unit/entity-readiness/workers-livestock-worker.test.ts` (15 tests, all
passing). The `livestock` worker is simulated end to end: the `livestock` wage band
(1600–2800c/hr), `milker`/`stockperson` specialties at minSkill 0.5, standing duties with
present/late/no_show attendance, 7-day bedding welfare, night-chore exposure, payroll, morale,
injury and observation are wired to live engine callers; and the two High standing-duty care
gaps are closed: Night completions now pay `CARE_TASK_SPECS.costCents` behind a cash gate
(LW-01), and the care-task gate enforces the `vet_assistant`/`livestock_safety` credential and
gloves PPE (LW-02).

- Technical support: **implemented; defect list empty** (LW-01..LW-07 fixed; see
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status)).
- Economic result: **not re-probed**; no season viability claim is made. The 365-day fixed-seed
  run remains unrun, so repeatability/economics are reported as unverified rather than failed.

Original audit verdict (2026-12-30, superseded): *Partially functional* — the two High defects
above remained open and no fixed-seed dispatcher probe had been run.

## Gate summary

| Gate | Result | Notes |
|---|---|---|
| Exposed | pass | one entry each for `hire_worker`, `manage_workforce`, `assign_task`, `pay_payroll`, `coach_worker`, `verify_task`, `delegate_work_order`; `roster` is closed to the 11 documented standing-duty tasks (LW-04 fixed) |
| Reachable | pass | wage band enforced on `hire_worker`; `get_hire_market` clamps asks into the published envelope (LW-07 fixed); night chores require installed lighting (LW-05 fixed); cert/PPE gate enforced (LW-02 fixed) |
| Executed | pass | dispatcher → handler → engine mutation chain lives; Night standing duty now pays the task cost and checks cash (LW-01 fixed) |
| Effective | pass | care stamps, bedding penalty, mastitis pressure, health deltas, night fatigue are real; feed reserve cannot silently stay empty behind a partial lot (LW-06 fixed) |
| Observable and recoverable | pass | `buildObservation().readiness` publishes role, specialty, skill, duty status, standing duties, bedding age, fatigue, night exposure, enabling tools |
| Settled and durable | pass | wages settle once + `pay_payroll`; standing-duty supply costs are posted once behind a cash gate (LW-01 fixed) |
| Repeatable and economical | not verified | no 365-day fixed-seed run; `run_round` is now window-idempotent and refuses a repeat `NOT_DUE` (LW-03 fixed) |

## Findings summary

| Id | Severity | Finding | Status |
|---|---|---|---|
| LW-01 | High | Night standing-duty completion skips `CARE_TASK_SPECS.costCents` and the cash gate | Implemented and verified |
| LW-02 | High | No `vet_assistant`/`livestock_safety` certification, PPE or biosecurity gate on the care duty path | Implemented and verified |
| LW-03 | Medium | `run_round` repeatable without a claim guard, charging cost each call | Implemented and verified |
| LW-04 | Medium | `roster` accepts care tasks beyond the documented standing-duty set | Implemented and verified |
| LW-05 | Medium | `night_work` exposure not gated by installed lights | Implemented and verified |
| LW-06 | Medium | Partial ration lot passes the feed prerequisite but silently credits nothing | Implemented and verified |
| LW-07 | Low | `get_hire_market` publishes wage asks above the role band | Implemented and verified |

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
