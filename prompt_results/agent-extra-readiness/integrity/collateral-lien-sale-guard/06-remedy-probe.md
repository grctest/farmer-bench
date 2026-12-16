# Stage 6 — Remedy probe

Question: breach a covenant; does `covenantRemedy` debit cash/fees or only emit a notice?

## What works

- `src/farmbench/engine/lender.ts#covenantRemedy` returns `waiverFeeCents = WAIVER_REQUEST_FEE_CENTS * breachCount`, `rateStepUpPts = BREACH_RATE_STEP_UP_PTS` and a cure-by day for a positive breach count (source-verified, lines 534–560).
- `checkLenderCovenants` consumes it: it posts `professional_fees` debit / `cash` credit for the fee via `postLedgerEntry`, re-derives `finance.cashCents`, appends waiver/breach/cure markers and increments `lender_spread_step_up_pts`, then emits a notice (lines ~1090–1140).
- The `interestAccrualNight` in the lending tail reads the spread step-up when pricing the operating-line rate (`lat.md/finance-night.md#Lending and covenants`).

## What is broken or missing

- The fee is charged once per year for unpriced breaches, so repeated breaches in one year cost one fee plus the step-up - arguably generous, but documented as a waiver request.

## Evidence

- Source-verified: `lender.ts` lines 534–560, 1085–1145; `lending-night.ts`.
