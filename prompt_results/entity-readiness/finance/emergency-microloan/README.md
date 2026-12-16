# Emergency microloan — entity readiness audit

Prompt: `prompts/plan-prompt/finance-10-emergency-microloan.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — distress gate, cap, unique id, once-per-10-day charge, due-day servicing and observation are live; the charge compounds on unpaid interest, and the loan row reports a zero annual rate. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run; the ~292%/year rate is provisional and punitive by design. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-cap.md](stage-1-identity-and-cap.md) · [stage-2-eligibility.md](stage-2-eligibility.md) · [stage-3-periodic-interest.md](stage-3-periodic-interest.md) · [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md) · [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` · `#EMERGENCY_MICRO_PERIOD_PCT` · `#EMERGENCY_MICRO_PERIOD_DAYS` · `#EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT` · `#EMERGENCY_MICRO_LOAN_PREFIX` · `#emergencyMicroLoanDrawCents` · `#emergencyMicroLoanInterestCents` · `#emergencyMicroDistressReason` · `#openEmergencyMicroLoan` · `#emergencyMicroCreditObservation` · `src/farmbench/engine/finance.ts#requestEmergencyMicro` · `#accrueEmergencyMicroInterest` · `src/farmbench/tools/registry/finance.ts#request_emergency_micro` · `#repay_term_loan`.
