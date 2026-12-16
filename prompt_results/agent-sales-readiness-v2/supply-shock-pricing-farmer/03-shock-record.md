# Stage 3 — Shock record

**Question:** does `createSupplyShockRecord` produce a real commodity-specific
record with magnitude and duration?

## What the source shows

- `src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord` validates the
  clock date, draws a seeded duration inside
  `[min_duration_days, max_duration_days]` from the `supply.shocks` stream, and
  returns a `SupplyShockRecordState` carrying `shockId`, `category`, `status`,
  start/expiry year+day, clamped `severity`, `priceMultiplier`, `rationingPct`,
  `substitutes`, `affectedProductCategories` and optional `affectedProductIds`.
- `advanceSupplyShocks` resolves `affectedProductIds` from the product catalog
  (`productIdsForCategories`) so a shock names concrete SKUs when the catalog is
  supplied.
- Records expire via `#expireSupplyShocks`, which flips `status` to `expired`.

## Verdict

**Works.** The record is typed, bounded, dated and product-scoped. Its magnitude
is a catalog literal tagged `estimate`/`low`, so the numbers are provisional but
explicitly labelled (not hidden).

## Evidence

Source-verified: `engine/supply-shocks.ts#createSupplyShockRecord`,
`#advanceSupplyShocks`, `#expireSupplyShocks`;
`catalog/data/supply-shocks/shocks.json`.
