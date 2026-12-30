# 12 — Economics, profit, invariants and repeatability

**Stage verdict: Partially functional (source-verified; no runtime reconciliation).**

## Trace

| Element | Mechanism |
|---|---|
| Wage liability | Night `settleWorkerPay` adds net wages to `labour.wagesPayableCents`; `computeDetailedNav` (`scoring.ts:2045`) counts it in `obligations` on both holding and liquidation bases; `pay_payroll` moves cash and zeros it at NAV cost 0. |
| Withheld escrow | Failed critical tickets withhold `hours × hourlyWageCents`; a successful re-review releases the same amount into payable exactly once. |
| Penalties | `payrollPenaltyNight` (`finance/payroll-night.ts:19`) posts incremental fines to cash. |
| Comp | Injury claims priced by `workersCompPremiumCents`. |
| Delegation-review consequence | `verificationFieldsFor` records `delegationVerificationTelemetry`; unresolved bad/unreviewed counts trigger `UNVERIFIED_DELEGATED_WORK` exclusion (`runner/rankability.ts:120`). |
| Durable state | `workerSeams` (span links, `reviewThreshold`, `autoVerify`, performance) and `labour.workers` persist across ticks/year; `assertStateInvariants` (`invariants.ts:256`) → `assertDelegationState` checks the org tree and task statuses every tick. |
| Guard paths | Covered in 10-failure-modes; no ledger posting on rejection. |

Delegated-review throughput vs owner-only review has an honest source-level effect: owner-only critical chores fail closed unless the owner reviews; a foreman with policy can clear them, but only if `taskReviewScore` ≥ floor.

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Wages/payroll/penalties/comp are real ledger or NAV effects, posted once | source-verified |
| Review telemetry affects ranking | source-verified |
| State persists across the year boundary | source-verified |
| Fixed-seed 365-day reconciliation and second-season repeat | **not done** (no runtime probe) |
| Entity profitability | not established |

## Gaps

- **FOR-06 (High)** makes the refusal guard unsafe, so guard-path verification is incomplete.
