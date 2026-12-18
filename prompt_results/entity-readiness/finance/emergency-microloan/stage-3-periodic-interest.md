# Stage 3 — Periodic interest (emergency microloan)

Verdict: **Partially functional**. Evidence class: **source-verified** (no runtime probe).

## Evidence matrix

| Gate / claim | Source evidence | Result |
|---|---|---|
| Once per 10-day period | `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest:572-638`: skips while `absoluteDay < chargedThrough + EMERGENCY_MICRO_PERIOD_DAYS`; stamps `microInterestChargedThroughDay` | Pass |
| Night caller is live | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:88` calls `accrueEmergencyMicroInterest(next, clock)` in the fixed Night order, before `serviceDueTermLoans` (`:89`) | Pass |
| Rate is not caller-supplied | `credit.ts#EMERGENCY_MICRO_PERIOD_PCT = 0.08`; helper `credit.ts#emergencyMicroLoanInterestCents:487-498` is the only charge math | Pass |
| Announced terms disclosed | Handler response `finance.ts:609-617` publishes `periodRatePct`, `periodDays`, `annualEquivalentPct`, `annualEquivalentBps`, `interestChargedPerPeriodCents`; `credit.ts#emergencyMicroCreditObservation:240-244` publishes the same from the observation | Pass (EM-02 resolved) |
| Charge base is the drawn principal | `finance.ts:601` passes `loan.balanceCents` (principal + capitalized prior charges), while `interestChargedPerPeriodCents` is `drawn * 0.08` | **Gap — EM-COMPOUND (Low, latent)** |
| Loan row carries the true rate | `finance.ts#requestEmergencyMicro:797` stamps `annualInterestBps: 0`; `tools/registry/finance.ts#get_credit_status:1462-1468` publishes it verbatim | **Gap — EM-BPS (Low)** |
| Rate is settled / calibrated | 8% per 10 days, ~292%/yr are provisional constants with no calibration source in scope | **Gap — EM-RATE (Low)** |
| Ledger posts one charge per period | `finance.ts:617-636` posts `interest` debit / `term_loan` credit of the period charge once; `totalInterestCents === 0` returns unchanged state | Pass |

## Complete trace

| Stage element | Symbol / file | Effect | Class |
|---|---|---|---|
| Public tool | No interest tool; Night-only settlement | No callable rate argument exists | source-verified |
| Handler | `tools/registry/finance.ts#request_emergency_micro` publishes derived rate fields at `:609-617` | Disclosure only | source-verified |
| Engine mutation | `finance.ts#accrueEmergencyMicroInterest:572-638` capitalizes one period charge into `balanceCents` and stamps `microInterestChargedThroughDay` | Debt grows once per period | source-verified |
| Night caller | `finance/lending-night.ts#interestAccrualNight:88`, called by `finance-system.ts#createFinanceSystem` each night | Fixed ledger-posting order | source-verified |
| Observation | `credit.ts#emergencyMicroCreditObservation` → `observe.ts#buildObservation:4330,4401` publishes `accruedChargeCents`, `nextChargeDay`, `periodRatePct`, `annualEquivalentBps` | Charge visible to agent | source-verified |
| Ledger effect | `interest` debit / `term_loan` credit, once per period (`finance.ts:618-635`); invariant `state/invariants.ts:1262-1270` forces loan balances to equal the `term_loan` account | Balanced, reconciled | source-verified |
| Exact source symbol | `credit.ts#EMERGENCY_MICRO_PERIOD_PCT`, `#EMERGENCY_MICRO_PERIOD_DAYS`, `#emergencyMicroLoanInterestCents`, `#emergencyMicroLoanNextChargeDay`; `finance.ts#accrueEmergencyMicroInterest` | — | source-verified |

## Arithmetic note (source-derived, not runtime)

A draw on day `D` sets `microInterestChargedThroughDay = 365·year + D` and
`dueDay = D + 10`. The first charge can post only on absolute day `D + 10`, which is the
same day `serviceDueTermLoans` services the loan. In the ordinary draw → due-day →
repay/default flow, therefore, exactly **one** 8% charge posts and the balance-based
compounding of EM-COMPOUND is latent rather than reachable. A loan that somehow stayed
open and undefaulted past its due day would compound; the current `serviceDueTermLoans`
path removes or defaults it at due day, so this is reported as a Low, one-guard-away
defect rather than a Medium one.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **EM-COMPOUND** (Low), **EM-BPS**
(Low), **EM-RATE** (Low).

## Resolved since prior audit

- EM-02 (prompt notes): the draw response now publishes `periodRatePct`, `periodDays`,
  `annualEquivalentPct`/`Bps` and `interestChargedPerPeriodCents`. Current source:
  `tools/registry/finance.ts:609-617` and `credit.ts#emergencyMicroCreditObservation:239-244`.
  Cross-checked and not re-reported as open.
