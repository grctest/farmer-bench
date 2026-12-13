# Emergency microloan - entity readiness audit

Entity: the emergency microloan (capped distress draw, flat 10-day period charge, due-day
repayment, single solvency effect).

Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: the distress-gated, capped draw is live with a unique id, a due day, a
  once-per-period Night charge and due-day servicing with remembered default. The loan row
  publishes a zero rate, the debt counter is not synced, and the cap is per draw with no
  aggregate limit.
- Economic viability: not established. The charge is 8% per 10 days (292% annual
  equivalent), provisional. No fixed-seed 365-day run was executed.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0
- High: 0
- Medium: 3 (EM-05, EM-06, EM-07)
- Low: 0

## Prior caveats re-checked

- EM-01 (distress gate): **resolved** - `emergencyMicroDistressReason` is called by the draw
  tool, which returns `NOT_ELIGIBLE` with `enablingTool: get_insolvency_status`.
- EM-02 (rate disclosure): **resolved** - the response publishes `periodRatePct`,
  `periodDays`, `annualEquivalentPct`/`Bps` and `interestChargedPerPeriodCents`.
- EM-04 (same-day id reuse after repayment): **resolved in current source** - the id suffix
  is a persisted monotonic `emergency_micro_seq`, never the loan-array length, so a repaid
  loan's id cannot be reused.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-cap.md](stage-1-identity-cap.md) | 1. Identity and cap |
| [stage-2-eligibility.md](stage-2-eligibility.md) | 2. Eligibility |
| [stage-3-periodic-interest.md](stage-3-periodic-interest.md) | 3. Periodic interest |
| [stage-4-repayment-default.md](stage-4-repayment-default.md) | 4. Repayment and default |
| [stage-5-solvency-nav.md](stage-5-solvency-nav.md) | 5. Solvency and NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS`,
  `#EMERGENCY_MICRO_LOAN_PREFIX`, `#EMERGENCY_MICRO_PERIOD_PCT`,
  `#EMERGENCY_MICRO_PERIOD_DAYS`, `#emergencyMicroDistressReason`,
  `#emergencyMicroLoanInterestCents`, `#emergencyMicroLoanDrawCents`.
- `src/farmbench/engine/finance.ts#requestEmergencyMicro`,
  `#accrueEmergencyMicroInterest`, `#serviceDueTermLoans`, `#issueTermLoan`,
  `#accrueTermLoanInterest`.
- `src/farmbench/tools/registry/finance.ts#request_emergency_micro`;
  `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`.
