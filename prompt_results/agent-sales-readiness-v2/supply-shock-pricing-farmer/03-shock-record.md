# Stage 3 — Shock record

**Question:** does `createSupplyShockRecord` produce a real commodity-specific
record with magnitude and duration?

**Verdict: YES for category, product scope, price magnitude and duration;
NO for severity as a magnitude.**

## Expected from the docs

- `lat.md/events-markets.md`: records are pure functions of seeded state,
  expire by their own end date, and stack/floored multipliers.
- `lat.md/catalog-domains.md`: the catalog owns shock definitions and their
  provenance (`estimate`/`low` today).
- `lat.md/enterprise-economics.md`: input cost flows into enterprise results.

## What works (source-verified)

`src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord`:

- validates the start date (`isYear`/`isDay`), throws `RangeError` otherwise;
- draws a seeded duration with
  `uniform(seed, 'supply.shocks', absoluteDay(year, day), 'duration', 0)` and
  maps it into `[min_duration_days, max_duration_days]`;
- writes `shockId`, `category`, `status: 'active'`, start/expiry year-day,
  `severity` clamped to [0, 1], `priceMultiplier`, `rationingPct`,
  `substitutes`, `affectedProductCategories` and (when supplied) the concrete
  `affectedProductIds` for every product in those categories
  (`productIdsForCategories` in `advanceSupplyShocks`).

The record is consumed by `supplyShockAffectsProduct`,
`supplyShockPriceMultiplier`, `supplyShockRationingPct`,
`supplyShockSubstitutes`, `activeRationingShock`, the invariant
`src/farmbench/engine/state/invariants-advanced-systems.ts#assertSupplyShocks`,
and the two read tools.

## Fixed-seed probe (runtime-probed)

`createSupplyShockRecord` with the catalog's `shock-fertilizer-spike`, clock
`{0,1}`, seed `'1'`:

```
shockId: shock-fertilizer-spike
category: fertilizer
severity: 0.6
priceMultiplier: 1.8
rationingPct: 75
started: [0, 1]
expires: [0, 57]          // 56 seeded days inside 21..120
affectedProductIds: 8
```

A fuel record on the same clock expires on day 31. Expiry sweep:
`expireSupplyShocks` flips `active` → `expired` once `day >= expiresDay`, and
the `supplyShocks` tick runs it every tick, so a past shortage stops moving
quotes (matches `lat.md/events-markets.md`).

## Gaps

- **S10 (Medium):** `severity` is stored and surfaced but prices nothing.
  `supplyShockPriceMultiplier` uses `record.priceMultiplier` and
  `supplyShockRationingPct` uses `record.rationingPct`; neither reads
  `severity`. The catalog's severity values (0.3–0.7) are display-only, so a
  "severity 0.7 grid outage" has exactly the same price effect as a
  "severity 0.3" one (both 1.0×).
- **S11 (Low):** the duration draw always uses index `0` with phase
  `'duration'`, not the definition id. Every shock that starts on the same
  absolute day therefore reads the same uniform value, so durations are
  perfectly rank-correlated across definitions rather than independent.
- **S18 (Low, latent):** `supplyShockRationingPct` (and `supplyShockSubstitutes`)
  ignore the optional product id that `supplyShockPriceMultiplier` honours. A
  product-filtered record would ration every product in its category while
  re-pricing only the listed SKUs. Today `advanceSupplyShocks` sets the product
  list to the whole category, so the mismatch is masked.
- The record provenance is only `estimate`/`low` in the catalog; no source
  register row or calibration band binds the per-shock annual probabilities
  beyond the generic 0.02–0.12 band in
  `src/farmbench/validity/calibration-bands-late.ts#LATE_CALIBRATION_BANDS`.

## Fixes

1. Give severity a priced role or delete it from the record: e.g. derive the
   effective multiplier as `1 + (catalogMultiplier - 1) * severity` and the
   rationing as `100 - (100 - catalogRationing) * severity`, publishing the
   derived values instead of the raw catalog ones (S10).
2. Key the duration draw by definition id: `uniform(seed, 'supply.shocks',
   absoluteDay(...), \`duration-${definition.id}\`, 0)` (S11).
3. Pass the product id into rationing/substitutes, or document that rationing is
   category-wide (S18).
