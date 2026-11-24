# Stage 4 — Servicing

Nightly interest, term service, overdraft distress and repayment must reduce the line honestly.

## Intended behavior

`lat.md/finance-night#Lending and covenants` describes interest accrual, term service and overdraft cover from the operating line.

## What works now (source-verified)

- **LM-7 FIXED:** `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts:58-69`) computes `lineRateBps` from `DEFAULT_PRIME_PCT + creditRateSpreadPct(rating) + stepUpPts` and passes it to `accrueInterest`; term interest, emergency-micro interest, term service and credit disbursement settlement follow (`:70-73`), with negative cash covered from available line (`:74-84`).
- `borrow_operating_line` / `repay_operating_line` (`src/farmbench/tools/registry/finance.ts:146-188`) post balanced cash/loan entries; collateral headroom is honored (LM-4).

## What is broken or missing now

- No v3 servicing defect remains open (the v3 hardcoded-800bps seam is now state-derived).

## Exact fixes

1. (Optional hardening) regression that a waived covenant breach raises subsequent interest via `lender_spread_step_up_pts`.

## v3 finding closed here

LM-7 — closed by the state-derived Night line rate (`lending-night.ts:58-69`).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
