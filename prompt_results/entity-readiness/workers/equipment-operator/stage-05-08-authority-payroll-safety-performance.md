# Equipment operator stages 5–8: authority, payroll, safety, performance

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 5 — Task assignment and review/delegation authority

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Binding requires qualification | `operatorQualifiedForOperation` (`scheduler/index.ts:278-392`) | source-verified |
| Delegation under review | `delegateWorkOrder` (`engine/delegation.ts:668-758`) | source-verified |
| Review entry | `verifyTask` (`delegation.ts:226-417`) | source-verified |
| Foreman blocked from spray/harvest review | `foremanCanAssignOrder` (`delegation.ts:704-706`; `scheduler/index.ts:306`) | source-verified |
| Rollback on reject | `delegateWorkOrder` returns unchanged `state` on every rejection (`delegation.ts:679-716`) | source-verified |

An operator doing spray/harvest must be owner-reviewed because a foreman cannot take those operations. Rejected bindings return the original state, so no operator hours are consumed on failure.

**Verdict: fully functional.**

## Stage 6 — Payroll, morale and retention

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Band-correct wage | `ROLE_WAGE_BAND` + hire clamp (`registry/labor.ts:432-484`) | source-verified |
| Overtime 1.5× | `dailyLaborCycle` (`labor-system.ts:147-152`) | source-verified |
| Pay settles once | `settleWorkerPay` (`labor-system.ts:931-951`) | source-verified |
| Payroll penalty | `payrollPenaltyCents` (`labour-management.ts:776-789`) | source-verified |
| Comp premium | `workersCompPremiumCents` (`labour-management.ts:792-797`) | source-verified |
| Morale / resignation | `moraleBand`/`resignationRisk` (`crew-morale.ts:6-16`) | source-verified |
| Wage can't be caller-forged | hire rejects out-of-band (`registry/labor.ts:478-484`) | source-verified |

A caller cannot set a wage above the band max or below the min to mint or siphon cash at hire; wages post once through `pay_payroll` with a distinct comp-premium line.

**Verdict: fully functional.**

## Stage 7 — Safety, PPE and health

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Injury roll | `rollInjury` (`labor-system.ts:211-276`) | source-verified |
| Injured unavailable | `workerAvailable` (`labor.ts:451-463`) | source-verified |
| PPE factor | `ppeStatus(state).factor` (`labor-system.ts:229`) | source-verified |
| Spray cert before order | `scheduler/index.ts:370-375`; activation `registry-work-order-activation.ts:435-494` | source-verified |
| Fatigue ↑ injury risk | `ergonomicInjuryRate`/`safetyIncidentRate` (`labor-system.ts:231-255`) | source-verified |

Injured/exhausted operators are removed from availability and do not silently complete work. Cold-start and overdue-calibration risk live in `scheduler/machine-capability.ts` (OPE-03, partially traced).

**Verdict: fully functional** for the traced gates.

## Stage 8 — Performance, coaching and autonomy

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Tier | `workerPerformanceTier` (`worker-performance.ts:41-49`) | source-verified |
| Coaching / warnings | `coachWorker` (`:132-160`), `warnWorker` (`:163-188`) | source-verified |
| Performance feeds skill | `workerSkillFactor` reads `performanceScore` (`workforce.ts:1134-1136`) | source-verified |
| Autonomy governs foreman verify | `setAutonomyPolicy` (`worker-performance.ts:191-229`) | source-verified |
| Failed review recoverable | `verifyTask` owner re-open (`delegation.ts:299-364`) | source-verified |

Coaching/warnings persist `performanceScore`, which feeds `workerSkillFactor` and `taskReviewScore`; a failed review is recoverable by owner re-review rather than destroying the worker.

**Verdict: fully functional.**
