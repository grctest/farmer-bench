# Stage 3 - RFV test: does a tested RFV change the quote or just decorate?

## Intended

A tested RFV should change the price an agent is paid for hay.

## Source

- Order a test: `testForageLot` (`forage.ts:1329-1385`) charges `FORAGE_TEST_COST_CENTS` to `crop_protection` cash, records a test with `resultDay = today + FORAGE_TEST_TURNAROUND_DAYS` (3, `forage-constants.ts:5`), bounded by `MAX_FORAGE_TESTS` and cash. Tool: `manage_forage` action `test` (`registry-work-order-forage.ts:220-235`).
- Resolve: `advanceForageNight` (`forage.ts:816-845`) computes `rfv` from the lot's `qualityPct` plus a seeded noise band when `ordinal >= resultDay`, revalues the held inventory lot (`valueCents`), writes `testedRfv` on both the forage lot and the inventory lot, and updates `valueCentsPerKg` with `rfvFactor = clamp(rfv/100, 0.6, 1.2)`.
- Sale: `sell_forage` (`markets.ts:790`) reads `rfv = lot.testedRfv ?? 100`, builds `marketPriceCentsPerUnit = max(1, round(catalogPrice * clamp(rfv/100, 0.6, 1.2) * (1 - spoilageShare)))`, and passes the lot's revalued per-unit book value into `settledLotPriceCents`.

## Assessment

Works: the test is priced, time-delayed, seeded, persisted and reflected in the settled price (directly through the revalued lot, and through the RFV-scaled market price when no book value is present). It is not an advisory notice. No finding.

Runtime: not re-probed.
