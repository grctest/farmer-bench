# The stockperson (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/workers-08-stockperson.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-30. No runtime probe was run; every claim below is `source-verified` unless labelled otherwise.

## Verdict

**Functional (findings implemented; targeted tests pass)** — re-verified 2027-01-02.

Technical support: **Functional** — all 11 findings are either implemented in `src/` or verified as already fixed, each covered by a focused regression in `tests/unit/entity-readiness/workers-stockperson-fixes.test.ts` (13 pass). STK-01/09/11 were already fixed in the shared tree (Night duty cash gate, derived action vocabulary, PPE gate on care tasks); STK-02..08 and STK-10 were implemented: `manage_livestock` health actions are stockperson-gated, `manage_herd_work` resolves the bound work-order operator, Night prerequisite failures record `no_show` without stamping `lastDone`, direct drench shares the mustered settlement, stock care outcomes are skill-scaled, a `quarantine_check` care task exists, Night duty hours respect the 1.5× shift cap, and `DUTY_UNAVAILABLE` notices carry a structured `enablingTool`.

Economic result: **Not probed.** No fixed-seed 365-day dispatcher run was executed; no profitability claim is made (the free-care loop hole is closed by the Night cost gate).

## Evidence summary

| Gate | Outcome | Worst finding |
|---|---|---|
| Exposed | Passed | One `manage_workforce` entry; `WORKER_SPECIALTIES.stockperson` present; no `stockperson` role or wage band |
| Reachable | Partial | `manage_workforce` always provider-visible; hire+specialty single action rolls back on skill failure |
| Executed | Partial | Night `advanceStandingDuties` is live; manual `runDutyRound` and chores work |
| Effective | Partial | Care tasks mutate herd health, quarantine and deadstock are real; specialty gate not on all paths |
| Observable / recoverable | Partial | Observation publishes specialty, duties, diagnostics, enabling tools; some notices lack structured enabling tool |
| Settled / durable | Partial | Wages, payroll penalty, comp premium, disposal compounding and diagnostics persist; Night duties skip cost settlement (STK-01) |
| Repeatable / economical | Not verified | No 365-day probe; style of repeatability shown by source only |

Evidence classes used: `source-verified` only (no `runtime-probed`, no new `committed-artifact`).

## Findings at a glance

- **STK-01 (Critical):** Night standing-duty rounds apply a care task's `healthDelta` with no `CARE_TASK_SPECS[task].costCents` debit and no cash check; only manual `runDutyRound` charges.
- **STK-02 (High):** `manage_livestock action=treat|drench|footbath|fec_test|call_vet` perform health-sensitive stock work with no stockperson specialty/skill gate.
- **STK-03 (High):** `manage_herd_work` mutating actions bypass the stockperson gate when `operatorId` is omitted; the `herd_work` work order binds any employed hand.
- **STK-04 (High):** a Night duty whose prerequisite fails is still recorded as `present` and its `lastDone` advanced.
- **STK-05 (Medium):** `manage_livestock action=drench` does not clear `fecEpg`, stamp a deworm care task, or move drench resistance, unlike `manage_herd_work action=drench`.
- **STK-06 (Medium):** stock health outcomes are not skill/performance-scaled; `workerSkillFactor` is never applied to stock work.
- **STK-07 (Medium):** no stockperson duty models a movement/quarantine check; standstill compliance is only evaluated lazily on sale/movement.
- **STK-08 (Medium):** `advanceStandingDuties` does not apply the daily 1.5× shift cap to duty hours.
- **STK-09 (Low):** `MANAGE_LIVESTOCK_ACTIONS` is a zero-caller export and omits the parasite actions (`fec_test`, `drench`); tool description omits them too.
- **STK-10 (Low):** `DUTY_UNAVAILABLE` notices carry the enabling tool only in free text, not as a structured field.

Full detail, exact file/symbol fixes, regression scenarios and the 2027-01-02 implementation status table are in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — source-symbol and runtime evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regression scenarios
- Stage documents (one per section-3 stage):
  - [stage-01-identity-specialty-assignment.md](stage-01-identity-specialty-assignment.md)
  - [stage-02-best-worst-conditions.md](stage-02-best-worst-conditions.md)
  - [stage-03-skills-certs-training.md](stage-03-skills-certs-training.md)
  - [stage-04-scheduling-capacity.md](stage-04-scheduling-capacity.md)
  - [stage-05-task-assignment-review.md](stage-05-task-assignment-review.md)
  - [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md)
  - [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md)
  - [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md)
  - [stage-09-duties-interactions-diagnostics.md](stage-09-duties-interactions-diagnostics.md)
  - [stage-10-failure-modes.md](stage-10-failure-modes.md)
  - [stage-11-observation-next-tool.md](stage-11-observation-next-tool.md)
  - [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

## Scope and limits

- Original derived docs read from `lat.md/` non-test Markdown plus root `README.md`/`CHANGELOG.md`.
- Implementation pass (2027-01-02) edited shared `src/` files and added `tests/unit/entity-readiness/workers-stockperson-fixes.test.ts`.
- Targeted `bun test` runs only: the new regression file passes 13/13; related suites pass except four pre-existing failures in shared files owned by other workers (listed in [findings-and-fixes.md](findings-and-fixes.md)).
- No whole-repo `tsc`, full test suite, build, golden regeneration or 365-day dispatcher probe was run.
- Prior report contents in the 7 original `NN-*.md` files remain pointers to the stage documents.
