# Stage 3 — Pricing and settlement math (operating line)

Verdict: **Partially functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Rate from persisted truth | `interestAccrualNight` computes `lineRateBps = round((DEFAULT_PRIME_PCT + (creditRateSpreadPct(rating) + stepUpPts + packageSpreadPts) * standingFactor) * 100)` | Pass |
| Integer cents | `accrueInterest` uses `Math.round((debtCents * annualRateBps * days) / (10000 * 365))` | Pass |
| Bounded inputs | `borrowOperatingLine`/`repayOperatingLine` require positive safe integers; rate comes from engine constants, not the caller | Pass |
| Interest posted once | `accrueInterest` posts debit `interest` / credit `accrued_interest`, then adds the same cents to `finance.debtCents` | Pass |
| Repayment order | `repayOperatingLine` pays accrued interest before principal and caps the payment at cash and debt | Pass |
| Settlement posting is balanced | `applyEffects` → `postLedgerEntry` rejects unbalanced entries | Pass |
| Published rate matches charged rate | `get_credit_status.rateBps` prices `equipment_term`, not the operating line | **Fail (OL-A)** |

## Trace

- Night caller: `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` → `src/farmbench/engine/finance.ts#accrueInterest`.
- Constants: `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT`, `#creditRateSpreadPct`, `#lenderStandingTermFactor`; `src/farmbench/engine/lender.ts#lenderLineSpreadPts`.
- Ledger accounts: `interest`, `accrued_interest`, `operating_loan`, `cash`.
- NAV: `src/farmbench/engine/scoring.ts#computeNav` consumes `finance.debtCents` as line debt plus `termLoanDebt` separately (no double count).

## Findings

- **Medium (OL-A)**: status/charged rate divergence described in stage 1. The agent cannot read the line's own all-in rate or spread step-up from `get_credit_status`; it must infer them from prime plus a documented formula.
- No caller-controlled rate, premium or price path was found for this instrument.
