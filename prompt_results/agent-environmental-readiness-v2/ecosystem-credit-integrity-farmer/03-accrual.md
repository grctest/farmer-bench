# Stage 3 — Accrual

Question: do credits accrue and pay from real acres?

## What works

- **source-verified** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` is published per kind (carbon 0.35,
  water_quality 12, biodiversity 1, nitrogen 8), `ecosystemCreditUnits` multiplies the rate by
  acres and reduces it for `measurementUncertaintyPct`, and
  `ecosystemCreditPaymentCents` converts units to cash.
- **source-verified** `settle_ecosystem_credits` is the paying tool; settlement stamps typed
  year/day fields beside the once-guard, so a record pays once.
- **source-verified** `ecosystemCreditsSettled` excludes paid records from the NAV bucket, so a
  credit is not counted twice (NAV then cash).

## Gaps

- Accrual is a one-shot calculation at verification, not a per-day accrual tied to actual stewardship during the year; a practice performed late can earn the same rate as one performed early.
- Uncertainty is a caller-supplied percentage, not a measured value; the engine has no authority for it.

## Fix

- Derive `measurementUncertaintyPct` from persisted evidence quality (soil-test freshness, imagery confidence) and prorate units by practice-days within the enrollment window.
