# Prompt: The hands-off delegator farmer

Static audit report for `prompts/scenario-prompts/88-hands-off-delegator-farmer.md`.
Re-derived from current source on 2026-12-29. **No runtime probe was executed** — every
claim below is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or
`historical`.

## Overall verdict

**Partially functional** (source-verified only; runtime behaviour not re-probed).

- **Technical support: partially wired.** The delegation tech tree — foreman hire/promote,
  bounded org tree, autonomy policy, delegated work orders, review lifecycle, Night
  auto-verification, withholding, alerts, invariants — exists end-to-end in source and is
  reachable from the public dispatcher. Two source-verified defects break advertised
  guarantees: (1) delegation review telemetry never reaches the rankability predicate
  (D-01, still open), and (2) the `paused_operator` recovery alert points at a tool that
  rejects paused orders.
- **Economic result: not established.** No fixed-seed 365-day dispatcher run was executed,
  so calibrated-autonomy vs blind-trust NAV, rework, withheld wages, urgency premiums,
  scheduler capacity and terminal settlement are not measured. Source-only evidence can
  prove a defect or an impossibility; it cannot prove profitability or runtime success.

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

## Finding summary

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

