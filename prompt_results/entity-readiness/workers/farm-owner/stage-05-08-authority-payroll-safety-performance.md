# Farm owner stages 5–8: supervision, payroll, safety, performance

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 5 — Task assignment, supervision and span of control

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner span = 10 | `OWNER_SPAN_OF_CONTROL = 10` (`engine/delegation.ts:35`) | source-verified |
| Foreman span = 5 (strictly smaller) | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:38`) | source-verified |
| Span enforced with specific code | `assignReport` → `SPAN_EXCEEDED` (`delegation.ts:199-205`) | source-verified |
| Owner supervision unassignable | `assignReport` `workerId === ORG_OWNER_ID` → `INVALID_REPORT` (`delegation.ts:192`) | source-verified |
| Owner is always a supervisor | `canSupervise` (`delegation.ts:57-65`) | source-verified |
| Hierarchy validated | `assertOrgHierarchy` (`delegation.ts:145-180`) | source-verified |
| Delegation tools hidden until hire | `available` predicates (`tools/registry/delegation.ts:33-34,73-74,167-168`) | source-verified |

`verifyTask` credits review without transferring root authority: owner review is unconditional
(`delegation.ts:322-339` skips the policy gate for the owner), while a foreman needs
`autoVerify` + score floor. A foreman over-span is refused with `SPAN_EXCEEDED`, not silently
added.

**Verdict: fully functional.**

## Stage 6 — Payroll and unpriced labour

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner wage never posted | owner branch zeroes `payAccruedCents`, sets `lastSettledPayCents = ownerLaborCostCents(...) = 0` (`labor-system.ts:667-679`) | source-verified |
| Owner excluded from settlement loop | `settleWorkerPay` only runs for hired workers after the owner early-return (`labor-system.ts:931-951`) | source-verified |
| Unpriced helpers | `ownerLaborCostCents` (`labor.ts:606-611`), `ownerWorkOutcome` (`:614-622`) | source-verified |
| Hired wages settle once | `settleWorkerPay` clears accrual, adds to `wagesPayableCents` (`labor-system.ts:931-951`) | source-verified |
| Payroll tool | `pay_payroll` (`tools/registry/labor-payroll.ts:19-221`) | source-verified |

Owner hours remain visible through `ownerHoursForState` (observation) while minting no wage
expense. An owner-only farm has `wagesPayableCents` unchanged by owner work, so its books can
balance (no phantom wage liability).

**Verdict: fully functional.**

## Stage 7 — Worker safety and illness (as staffing constraints)

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Injury roll (hired only) | private `rollInjury` (`labor-system.ts:211-276`) | source-verified |
| Illness roll | private `rollWorkerIllness` (`labor-system.ts:282-310`) | source-verified |
| Unavailability | `workerAvailable` checks injury/illness/timeOff/fatigue<90 (`labor.ts:451-463`) | source-verified |
| Comp claim posting | `labor-system.ts:987-1030` | source-verified |
| Recovery countdown | injury/illness `daysRemaining-1` at Night (`labor-system.ts:683-698`) | source-verified |

The owner is exempt (owner is not in the worker loop), which matches scope (owner injury/illness
out of scope). Hired-worker absence removes them from `workerAvailable` and queued work can be
reassigned via `delegate_work_order`. Note `rollInjury` is **not exported** despite prompts
citing `labor-system.ts#rollInjury` (OWN-03).

**Verdict: functional** for hired workers; owner safety is out of scope by design.

## Stage 8 — Performance, autonomy and supervision

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Performance tier | `workerPerformanceTier` (`engine/worker-performance.ts:41-49`) | source-verified |
| Coaching / warnings | `coachWorker` (`:132-160`), `warnWorker` (`:163-188`) | source-verified |
| Autonomy grant is foreman-only | `setAutonomyPolicy` → `FOREMAN_NOT_AUTHORISED` for non-foreman (`:191-229`) | source-verified |
| Review score | `taskReviewScore` (`:85-99`) | source-verified |
| Night fold to seam | `advanceWorkerPerformanceNight` (`:232-293`) | source-verified |

The owner is the root reviewer by construction (`ORG_OWNER_ID`), and delegating review to a
foreman does not change that root identity. `workerPerformanceTier`/`coachWorker`/`warnWorker`
operate on hired workers; the owner has no worker seam, so they are correctly not applicable.
Performance and fatigue feed assignments via `workerSkillFactor` (`workforce.ts:1127-1146`) and
`taskReviewScore`.

**Verdict: functional** for the foreman/hired-worker authority; the owner's role as root is
intact.
