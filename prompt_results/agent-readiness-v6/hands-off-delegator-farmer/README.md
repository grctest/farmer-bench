# Prompt: The hands-off delegator farmer

Static audit report for `prompts/scenario-prompts/88-hands-off-delegator-farmer.md`.
Re-derived from current source on 2026-12-29; all six open findings were remediated and
verified on 2026-12-31.

## Current status (post-remediation, 2026-12-31)

**Implemented and verified: D-01, LCF-05, LCF-06, LCF-07, LCF-08, LCF-09.**

- **Technical support: fully wired.** All six source-verified defects from the audit are
  fixed at the root cause and covered by regression tests:
  delegated-review telemetry now flows into the attempt manifest, result record and
  rankability predicate (D-01); the paused-operator alert points at the working
  `resume_work_order` recovery path (LCF-05); haul reviews enforce the foreman
  `reviewThreshold` (LCF-06); same-day delegation re-reviews supersede the earlier verdict
  (LCF-07); `set_autonomy_policy` is hidden until a foreman exists (LCF-08); and the
  review-backlog alert names `verify_task` (LCF-09).
- **Economic result: not measured.** No fixed-seed 365-day dispatcher probe was executed
  in this remediation pass, so calibrated-autonomy vs blind-trust NAV/rework/withheld
  wages are still unmeasured. The technical finding that kept blind-trust runs rankable
  (D-01) is fixed; the evaluator can now rank them correctly once such a run is executed.

## Finding summary (current)

| Id | Severity | Finding (one line) | Status |
|---|---|---|---|
| D-01 | High | Delegated-review telemetry never reached `verificationRankabilityConsequence` | Implemented and verified |
| LCF-05 | Medium | `paused_operator` alert named `delegate_work_order`, which rejects paused orders | Implemented and verified |
| LCF-06 | Medium | `verifyTask` haul-review path ignored the foreman `reviewThreshold` | Implemented and verified |
| LCF-07 | Medium | Same-day second delegation review was dropped by the shared verification once-key | Implemented and verified |
| LCF-08 | Low | `set_autonomy_policy` was advertised before any hire | Implemented and verified |
| LCF-09 | Low | `reviewBacklog` alert `enablingTool` was `get_task_queue` | Implemented and verified |

Full detail, fixes, regression scenarios and implementation evidence are in
[findings-and-fixes.md](findings-and-fixes.md).

## Pre-remediation snapshot (2026-12-29, preserved)

The following verdict and tables describe the audit state before remediation. They are kept
as evidence of the original findings, not as the current status.

**Partially functional** (source-verified only; runtime behaviour not re-probed).

- **Technical support: partially wired.** The delegation tech tree — foreman hire/promote,
  bounded org tree, autonomy policy, delegated work orders, review lifecycle, Night
  auto-verification, withholding, alerts, invariants — existed end-to-end in source and was
  reachable from the public dispatcher. Two source-verified defects broke advertised
  guarantees: (1) delegation review telemetry never reached the rankability predicate
  (D-01), and (2) the `paused_operator` recovery alert pointed at a tool that rejected
  paused orders.
- **Economic result: not established.** No fixed-seed 365-day dispatcher run was executed,
  so calibrated-autonomy vs blind-trust NAV, rework, withheld wages, urgency premiums,
  scheduler capacity and terminal settlement were not measured.

The prompt's own gate is explicit: a stage is **fully functional only when all applicable
gates pass**, including a fixed-seed 365-day run that reaches terminal state without
harness faults. Since that run was not performed, no stage is recorded as fully functional.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Read directly from current `src/` and `lat.md/` on 2026-12-29 | All claims in this report |
| `committed-artifact` | Dated artifacts checked in to the repo | None relied on |
| `runtime-probed` | A dispatcher run in this session | **None** — not performed |
| `historical` | Prior audit prose kept only as a lead | D-01 seed only |

Seed / ruleset / opening scenario / horizon: no evidence item used here carries a run
because no run was executed. Default reference seed `--seed 1` and 365-day horizon are the
intended prompt values but are **unprobed**.

## Finding summary (pre-remediation, 2026-12-29)

| Id | Severity | Finding (one line) |
|---|---|---|
| D-01 | High | Delegated-review telemetry never reaches `verificationRankabilityConsequence`; blind trust still ranks |
| LCF-05 | Medium | `paused_operator` alert names `delegate_work_order`, which rejects paused orders (`WORK_ORDER_NOT_QUEUED`) |
| LCF-06 | Medium | `verifyTask` haul-review path ignores the foreman `reviewThreshold` that the ticket path enforces |
| LCF-07 | Medium | Same-day second delegation review is dropped by the shared verification once-key, so `delegatedReview` telemetry lags task `reviewState` |
| LCF-08 | Low | `set_autonomy_policy` is advertised before any hire although the handler always rejects |
| LCF-09 | Low | `reviewBacklog` alert `enablingTool` is `get_task_queue`, not `verify_task` |

Full detail, exact fixes and positive/negative regression scenarios in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchors, schema parity, registry parity, invariants
- [findings-and-fixes.md](findings-and-fixes.md) — ranked defects, fixes, regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-foreman-setup.md](02-foreman-setup.md)
- [03-autonomy-policy.md](03-autonomy-policy.md)
- [04-delegation.md](04-delegation.md)
- [05-review.md](05-review.md)
- [06-failure-modes.md](06-failure-modes.md)
- [07-profit.md](07-profit.md)

## Method

1. Read the required design docs (`lat.md/machinery-labor.md`, `scheduler.md`,
   `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`,
   `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
   `lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`.
2. Traced source-first from `TOOL_REGISTRY` → `availableToolsForState` →
   `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
   scheduler / Night → observation → ledger/scoring → invariants.
3. Did **not** run `bun test`, the full check chain, or a live model provider. Did **not**
   modify `src/`, tests, catalogs, config, or `lat.md/`.
4. Treated prior reports as leads only; the "resolved" D finding was re-derived from
   current source.

## Notes on the prior report

The previous v6 report in this folder was a symbol-anchor stub (48 anchors resolved, one
finding: an unexported `runNightDomainPasses`). This pass replaces it: `runNightDomainPasses`
is an internal helper of `createLaborSystem` (deliberately unexported), so it is not a
defect. The current "still open" item from the prompt (D-01) was re-verified and remains
open.

