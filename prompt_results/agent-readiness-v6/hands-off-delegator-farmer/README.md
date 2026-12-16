# Hands-off delegator farmer — agent readiness audit (v6)

**Persona:** absentee-by-design manager. Edge is trust with guardrails: foreman autonomy, review thresholds, auto-verification, coaching on drift.
**Verdict: Partially functional.** Technical support: hierarchy, policy, delegation, review and Night auto-verification are wired; the review outcome does not reach rankability and spend authority is open by default. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass) with targeted machinery-labor, scheduler, community-welfare, finance, scoring, invariants, tool-domains, tool-catalog, tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `get_delegation_status`/`get_org_chart` → `hire_worker`/`promote_worker`/`assign_report` → `set_autonomy_policy` → `assign_task`/`delegate_work_order` → `verify_task`/`reinstruct_task` → `advanceDelegationNight`/`advanceWorkerPerformanceNight` → payroll → rankability/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Foreman setup | fully functional | [stage-2-foreman-setup.md](stage-2-foreman-setup.md) |
| 3 | Autonomy policy | fully functional | [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) |
| 4 | Delegation | partially functional | [stage-4-delegation.md](stage-4-delegation.md) |
| 5 | Review | fully functional | [stage-5-review.md](stage-5-review.md) |
| 6 | Failure modes | partially functional | [stage-6-failure-modes.md](stage-6-failure-modes.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| HD-1 | High | Delegation review outcomes never reach `verificationRankabilityConsequence`: the attempt manifest passes only outcome and failure class (prior D-01) | `src/farmbench/season/attempt.ts` (rankability assembly), `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` |
| HD-2 | Medium | A foreman with no configured spend limit has unlimited delegation authority; limits are opt-in | `src/farmbench/engine/workforce.ts#withinSpendAuthority` |
| HD-3 | Medium | Delegated-job cost is an acreage proxy, not the real order cost, so the spend gate can approve a job far above the foreman's limit | `src/farmbench/engine/workforce.ts#delegatedJobCostCents` |
| HD-4 | Low | `delegationQuality` mixes reviewed and unreviewed tickets without publishing the denominator, so a threshold can appear met on thin evidence | `src/farmbench/engine/worker-performance.ts#delegationQuality` |

D-02/D-03 remain open in their prior Medium/Low classes; `get_delegation_status` is singly registered. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
