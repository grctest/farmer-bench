# Stage 3 — Shock record

**Question:** does `createSupplyShockRecord` produce a real commodity-specific
record with magnitude and duration?

## Source trace

`src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord` is called by
`advanceSupplyShocks` for every shock returned by `rollSupplyShocks` (a live
chain through `createSupplyShockSystem` → `createStandardSystems` → session;
see [02-shock-rolling.md](02-shock-rolling.md)).

The record contains:

- `id` (`SS-<year>-<definitionId>`, uniqued by `uniqueShockId`)
- `shockId` (catalog definition id, e.g. `shock-fuel-rationing`)
- `category` (`fuel`, `fertilizer`, `parts`, `grid`, `bridge`, `broadband`)
- `status` (`active` / `expired`)
- `startedYearIndex` / `startedDay` and `expiresYearIndex` / `expiresDay`
- `severity` (definition value clamped to 0..1)
- `priceMultiplier`, `rationingPct`, `substitutes`
- `affectedProductCategories` and, when the product catalog was passed, the
  concrete `affectedProductIds` computed by `productIdsForCategories`.

The duration draw uses the seeded stream coordinate
`uniform(seed, 'supply.shocks', absoluteDay(...), 'duration', 0)` and the
catalog band `min_duration_days..max_duration_days`. Expiry is read by
`supplyShockExpired` and is also materialised by `expireSupplyShocks` on the
next tick.

## Runtime evidence

From `probes/probe-supply-shock-roll.ts` (exact `createSupplyShockRecord`
draws) and the live dispatcher probes:

| Seed | Record | Start | Expires | Severity | Multiplier | Ration | Products |
|---|---|---|---|---|---|---|---|
| 10 | `shock-fuel-rationing` | 0/1 | 0/29 | 0.5 | 1.5× | 60% | `diesel` |
| 13 | `shock-fertilizer-spike` | 0/1 | 0/72 | 0.6 | 1.8× | 75% | 8 fertilizer/amendment SKUs |
| 13 | `shock-fertilizer-spike` (record probe) | 0/1 | 0/72 | 0.6 | 1.8× | 75% | passed 3 SKUs in isolated helper call |

`get_supply_shocks` returned the live seed-10 record with the same fields,
including `expiresDay: 29` and `affectedProductIds: ["diesel"]`, and
`get_input_market` echoed the same record under `activeShocks`.

`lat.md/events-markets.md#Supply shocks and competitors` says these records are
pure functions of seeded state and expire by their own end date through
`expireSupplyShocks`. The record is real, persisted in `state.supplyShocks`
(`src/farmbench/engine/state/types.ts#SupplyShockRecordState`), and is not a
notice-only placeholder.

## Verdict

**Pass.** A seeded shock produces a commodity/category-specific active record
with concrete magnitude, multiplier, rationing rate and expiration date.
