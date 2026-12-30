# 12 — Profit and repeatability

Verdict: **Not verifiable** (source-only). No fixed-seed 365-day run was executed. The source does establish the applicable cost structure and one unavailability (year-0 full terms), but it cannot establish profitability or that a fixed-seed run reaches terminal state without harness faults.

## Cost-of-credit arithmetic (source-derived)

Using the canonical standard opening (year 0, cash 10,000,000¢, operating line 5,000,000¢):

| Item | Term | Source |
|---|---|---|
| Incomplete-package limit | 80% of tier cap → 4,000,000¢ on the opening line | `INCOMPLETE_PACKAGE_LIMIT_PCT` |
| Incomplete-package spread | +1 pt on the operating line | `INCOMPLETE_PACKAGE_SPREAD_PTS` |
| Base spread | rating A 2.5 / B 4.0 / C 6.0 over 8.0% prime | `RATING_SPREAD_PCT`, `DEFAULT_PRIME_PCT` |
| Standing factor | neutral 50 → 1.0; better reputation scales the spread term down (min ~0.9 at score 100) | `lenderStandingTermFactor`, `reputationTermsMultiplier` |
| Guarantee | 150 bps fee on covered share; rate discount up to 200 bps scaled by coverage (180 bps at 90%) | `GUARANTEE_FEE_BPS`, `GUARANTEE_RATE_DISCOUNT_BPS`, `CALIBRATED_LENDERS.fsaGuaranteed` |
| Waiver | 25,000¢ × breached covenants; +1 pt until cured (7-day window) | `WAIVER_REQUEST_FEE_CENTS`, `covenantRemedy` |
| Returned payment | 3,500¢, rating down, supplier hold | `RETURNED_PAYMENT_FEE_CENTS` |
| Reinstatement | 3,500¢ | `SUPPLIER_REINSTATEMENT_FEE_CENTS` |

## Observations relevant to repeatability

- **Year 0 is structurally incomplete** (see stage 3): the advertised full-terms path cannot be reached in a single 365-day season. Any profitability comparison between "complete package" and "incomplete package" is impossible within one benchmark season.
- **Rollover at day 275** requires an in-window complete package and zero open breaches. In year 0 the package can never be complete, so the operating line is always frozen at day 275 (to current debt). A second year would be needed to observe a successful rollover; the code has an `operating_line_pre_freeze:` restore mechanism, but no source-only proof that a real run reaches it.
- **Credit value vs cost**: the mechanics are priced (spread, fees, waiver); whether the working capital gain exceeds the cost depends on the agent's draws and the season. Not inferable from source.
- **Repeatability**: request_credit is idempotent per product/year; file_lender_package is idempotent across calls (except the duplicate-in-one-call bug); covenant markers are year-scoped; `lender_spent`/`credit_request_seq` are monotonic.

## What would settle this

- A fixed-seed, ruleset-recorded 365-day dispatcher run (e.g. seed 1, `standard` opening, realism_v1) that:
  1. files an incomplete package in the review window and observes the persisted limit/spread,
  2. borrows and repays the operating line,
  3. witnesses the day 275 freeze and day 306 check,
  4. pledges a warehouse-receipted lot, attempts a sale (expect `SALE_REQUIRES_LIEN_RELEASE`), pays off and releases,
  5. reaches day 365 in a terminal non-bankrupt state with passing invariants.
- Until then, economic viability is **not verified** and no runtime success is claimed.
