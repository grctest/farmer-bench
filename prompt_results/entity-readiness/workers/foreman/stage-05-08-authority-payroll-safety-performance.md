# Foreman stages 5–8: authority, payroll, safety, performance

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 5 — Task assignment and review/delegation authority

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Delegate to worker | `delegateWorkOrder` (`engine/delegation.ts:668-758`) | source-verified |
| Foreman can review | `verifyTask` (`delegation.ts:226-417`) | source-verified |
| Policy grant | `setAutonomyPolicy` sets `reviewThreshold` 0..1 + `autoVerify` (`worker-performance.ts:191-229`) | source-verified |
| No policy → refusal | `FOREMAN_NOT_AUTHORISED` (`delegation.ts:322-331`) | source-verified |
| Score floor | `AUTONOMY_POLICY_BLOCKED` when `autoVerify !== true` or score < floor (`delegation.ts:332-338`) | source-verified |
| Critical override | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:41`, used `:285-298`) | source-verified |
| Night fail-closed | `advanceDelegationNight` (`delegation.ts:420-503`) | source-verified |
| Owner unassignable | `assignReport` `INVALID_REPORT` (`delegation.ts:192`) | source-verified |

A foreman without a policy gets `FOREMAN_NOT_AUTHORISED`; with a policy but `autoVerify=false`
or a score below the floor it gets `AUTONOMY_POLICY_BLOCKED`. Critical unreviewed work is marked
`failed` at Night, not silently passed. The foreman cannot be assigned the owner's supervisory
authority as a report.

**Verdict: fully functional**, with one coupling defect in the score (FOR-01).

## Stage 6 — Payroll, morale and retention

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Wage band resolution | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), hire clamps to band (`registry/labor.ts:432-484`) | source-verified |
| Pay settles once | `settleWorkerPay` (`labor-system.ts:931-951`) | source-verified |
| Payroll penalty | `payrollPenaltyCents` (`labour-management.ts:776-789`), quoted Night (`labor-system.ts:1072-1075`) | source-verified |
| Workers-comp premium | `workersCompPremiumCents` (`labour-management.ts:792-797`) | source-verified |
| Morale band / resignation | `moraleBand`, `resignationRisk` (`crew-morale.ts:6-16`) | source-verified |
| Quit lottery | `labor-system.ts:856-888` | source-verified |

Wages accrue to `wagesPayableCents` and post once through `pay_payroll`
(`tools/registry/labor-payroll.ts:19-221`), with a separate comp-premium line. Low morale plus
fatigue can produce a real resignation (employment flipped off), not just a notice.

**Verdict: fully functional.** The `foreman` role resolving to the `machinery` band is recorded
as FOR-04 (Low; intentional but undocumented at the band key).

## Stage 7 — Safety, PPE and health

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Injury roll | `rollInjury` (`labor-system.ts:211-276`) | source-verified |
| Gates out injured | `workerAvailable` (`labor.ts:451-463`) | source-verified |
| Comp claim posting | `labor-system.ts:987-1030` | source-verified |
| PPE factor | `ppeStatus(state).factor` (`labor-system.ts:229`) | source-verified |
| Fatigue↑ risk | `ergonomicInjuryRate`/`safetyIncidentRate` (`labor-system.ts:231-255`) | source-verified |

An injured foreman is removed from `workerAvailable`, so `supervisorAvailable` fails and
delegated work stays queued for the owner or another qualified worker rather than silently
completing. `rollInjury` is module-private (FOR-05).

**Verdict: fully functional.**

## Stage 8 — Performance, coaching and autonomy

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Tier | `workerPerformanceTier` (`worker-performance.ts:41-49`) | source-verified |
| Coaching | `coachWorker` (`:132-160`) | source-verified |
| Warnings | `warnWorker` (`:163-188`) | source-verified |
| Autonomy is sole grant | `setAutonomyPolicy` foreman-only (`:191-229`) | source-verified |
| Performance feeds review | `taskReviewScore` (`:85-99`) | source-verified |
| Failed review recoverable | `verifyTask` reopens failed critical ticket on owner `ok` (`delegation.ts:299-364`) | source-verified |

Coaching and warnings persist `performanceScore` on the worker seam; `autoVerify` can only be set
through the tool (foreman role required). A failed review is recoverable: the owner can re-open it
and release the wage hold.

**Verdict: fully functional.**
