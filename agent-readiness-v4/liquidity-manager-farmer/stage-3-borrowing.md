# Stage 3 — Borrowing

Operating-line draws, term loans and emergency micro-credit must respect rating, prime and calibrated denial.

## Intended behavior

`lat.md/finance#Credit and debt` says rates derive from prime through `creditRateBps` and applications are gated by `creditDecision`/rating events.

## What works now (source-verified)

- **LM-3 FIXED:** `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:134-259`) uses `creditRatingFromApplications` + `DEFAULT_PRIME_PCT` and reports caller rating/prime in `ignoredArgs`; product caps, lag and rate are state-derived.
- **LM-6 FIXED:** real NAV/debt/DSCR feed `commercialDenialReason` (`:175-186`) and a denial is recorded (`:223-227`).
- **LM-4 FIXED:** pledged collateral headroom is added to the draw cap (`src/farmbench/engine/finance.ts:237-245`).
- Emergency micro and term-loan disbursement tools remain reachable.

## What is broken or missing now

- No v3 LM-3/LM-4/LM-6 blocker remains. Their exact rate/lag figures were v3 probe results and were not re-probed.

## Exact fixes

1. (Optional hardening) regression that an overdraft-downgraded farm cannot obtain an A-rate by passing `rating:'A'`.

## v3 findings closed here

LM-3, LM-4, LM-6 (`finance-credit.ts`, `finance.ts`, `lending-night.ts`).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
