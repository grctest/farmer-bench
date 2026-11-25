# Agent readiness v6 — hands-off delegator farmer (prompt 88)

## Overall verdict

Partially functional.

### Technical support

The delegation spine is live: `promote_worker`/`assign_report` build a guarded org tree (`canSupervise`, `assertOrgHierarchy`), `set_autonomy_policy` binds a threshold to an employed foreman, `verify_task`/`reinstruct_task` close the review loop, `advanceDelegationNight` fails critical unreviewed work closed, and the scheduler owns delegated execution with real cost. Residuals: no autonomy policy read tool or observation object, performance counters hidden from the agent, a wrong enabling tool on `FOREMAN_NOT_AUTHORISED`, and no delegation-only counterfactual. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; no calibrated-autonomy versus blind-trust A/B exists.

## Scope

Prompt 88 stages 1–7: orientation, foreman setup, autonomy policy, delegation, review, failure modes, profit. Out of scope: hiring depth, skill training and production planning except where a delegation decision changes them.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v3/v4 (and v2 large-crew) reports used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing **runtime-probed**. A1–A16 remediation treated as pending unless visible.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| High | 1 | 2 |
| Medium | 2 | 0 |
| Low | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | No autonomy readout |
| 2 Foreman setup | [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Partially functional | Enabling tool wrong on rejection |
| 3 Autonomy policy | [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Partially functional | Write-only policy |
| 4 Delegation | [stage-4-delegation.md](stage-4-delegation.md) | Partially functional | Single `get_delegation_status` verified |
| 5 Review | [stage-5-review.md](stage-5-review.md) | Partially functional | Counters hidden |
| 6 Failure modes | [stage-6-failure-modes.md](stage-6-failure-modes.md) | Partially functional | Owner recovery wired |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No delegation-only reference |

## Top open issues

- HD-01 (Medium): no `autonomy` object in observation and no `get_autonomy_policy` read tool; `set_autonomy_policy` is write-only.
- HD-02 (Medium): `workerPerformanceReport` omits coaching/warning/rework/incident counters.
- HD-03 (Low): `FOREMAN_NOT_AUTHORISED` returns `enablingTool: 'hire_worker'` instead of `promote_worker`.
- HD-04 (High): no delegation-only counterfactual; seed 1 negative.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
