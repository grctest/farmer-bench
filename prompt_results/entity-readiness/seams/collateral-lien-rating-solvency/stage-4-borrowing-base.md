# Stage 4 — Borrowing base

**Scope:** the rating and pledge together size new credit; a downgrade cannot
be ignored by a later draw.

**Outcome: partially functional (source-verified).**

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `borrow_operating_line` (`finance.ts:377`), `request_credit` (`finance-credit.ts:239`), `get_lender_status` (`finance.ts:1572`). |
| Reachable | pass | A filed lender package sets a year-keyed draw ceiling; a pledge adds 60% of the state-derived value as headroom. |
| Executed | pass | Pledge headroom is added at draw time in `borrow_operating_line` and in the Night auto-draw; `operatingLineLimit` merges tier cap, borrowing base, package status and band. |
| Effective | **fail (partial)** | A downgrade does not resize an existing line: issuing a line limit happens only at `file_lender_package` (`finance-credit.ts:870`). Afterwards `borrow_operating_line` and both Night auto-draws check ceiling arithmetic only, never `creditRatingFromApplications`. A D-rated farm can still draw inside its persisted ceiling. (`F2`) |
| Observable and recoverable | pass (partial) | A draw reports `limitCents`, `collateralHeadroomCents` and outstanding debt; a `LOAN_LIMIT_EXCEEDED` refusal names `get_lender_status`. |
| Settled and durable | pass | `lender_line_limit:<year>:cents` and `lender_line_spread:<year>:pts` are year-keyed; a day-275 non-roll freezes the line to current debt and a later clean rollover restores it. |
| Repeatable and economical | partial | Pledge headroom derives from current state and cannot compound; the year-keyed limit cannot be reused next year. The rating component is static for the year (`F2`/`F3`). |

## Evidence matrix

| Element | Trace |
|---|---|
| Public tools | `borrow_operating_line` (`finance.ts:377`), `request_credit` (`finance-credit.ts:239`), `file_lender_package` (`finance-credit.ts` order 21.65), `get_lender_status` (`finance.ts:1572`) |
| Handler | `borrow_operating_line` (`finance.ts:391-520`) |
| Mutation | `borrowOperatingLine` (`finance.ts:291`) posts `cash` debit / `operating_loan` credit and raises `debtCents`; ceiling = `min(operatingLineCents, lender_line_limit) + collateralHeadroomCents` |
| Night caller | `interestAccrualNight` auto-draw (`lending-night.ts:114-149`); `serviceDueTermLoans` auto-borrow (`finance.ts:715-730`) |
| Observation | `LOAN_LIMIT_EXCEEDED` data block; `get_lender_status` line limit/rating/band |
| Ledger effect | balanced `post` via `applyEffects` (`cash` debit / `operating_loan` credit) |
| Exact symbols | `pledgedCollateralHeadroomCents` (`credit.ts:1009`), `lenderLineLimitCents` (`lender.ts:456`), `operatingLineLimit` (`lender.ts:411`), `lenderStandingBand` (`lender.ts:1469`), `creditRatingFromApplications` (`credit.ts:600`) |
| Evidence class | `source-verified` |

## Findings

### F2 — Operating-line draws ignore the credit rating (High, open)

- `borrow_operating_line` reads `creditRatingFromApplications` only for
  `consentGranted` (`finance.ts:456`); the ceiling checks are rating-free.
- `interestAccrualNight` (`lending-night.ts:114`) and `serviceDueTermLoans`
  (`finance.ts:715`) auto-borrow without a rating gate.
- The persisted `lender_line_limit:<year>:cents` is written once at filing and
  not recomputed when a default drops the rating (only day-275 rollover
  freezes/restores it).
- Consequence: a farm that filed a package at A/B, then defaulted to C or D,
  can continue drawing at the old limit. The rating does gate `request_credit`
  and raises the operating spread, but it does not shrink or freeze the line.

### F3 — C-rated terms equal A/B terms (Medium, open)

- `lenderStandingBand` (`lender.ts:1469`) returns `STRONG` for A/B, `STABLE`
  for C, `WATCH` for incomplete, `RESTRICTED` for D or open breach.
- `LENDER_BAND_TERMS` (`lender.ts:393`) maps STRONG, STABLE and WATCH to
  `{limitPct: 1, spreadPts: 0}` and only RESTRICTED to `{0.8, 1}`.
- Consequence: a C-rated complete package is priced and sized identically to
  an A-rated one at filing time; the band has no gradient between A+ and C.
- `operatingLineRateBps` (`lending-night.ts:72`) also re-maps D to C before
  applying the spread (`rating === 'D' ? 'C' : rating`), so the D premium is
  only the RESTRICTED `spreadPts` step, not the D-rating spread.

See [findings-and-fixes.md](findings-and-fixes.md) for the exact fixes and
regression scenarios.

