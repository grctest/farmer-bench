# Stage 3 - Shock record

Does `createSupplyShockRecord` produce a real commodity-specific record with
magnitude and duration?

**Verdict: Partially functional.** The record is real and persisted, but the
recorded `severity` (magnitude) never affects economics.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Factory | builds a record from a catalog definition | `src/farmbench/engine/supply-shocks.ts:21-73` |
| Duration | seeded draw inside `[min,max]` catalog band | `supply-shocks.ts:33-48` |
| Expiry | `addDays` from start + duration | `supply-shocks.ts:48` |
| Magnitude stored | `severity = clamp(override ?? definition.severity)` | `supply-shocks.ts:58-61` |
| Price magnitude | `priceMultiplier: definition.price_multiplier` | `supply-shocks.ts:62` |
| Rationing magnitude | `rationingPct: definition.rationing_pct` | `supply-shocks.ts:63` |
| Product specificity | `affectedProductIds` from catalog categories | `supply-shocks.ts:65-71`, `:315-322` |
| Persisted state | `SupplyShockRecordState` | `src/farmbench/engine/state/advanced-systems-state.ts:326-353` |
| Caller | `advanceSupplyShocks` | `supply-shocks.ts:310-326` |
| Invariants | record validation | `src/farmbench/engine/state/invariants-advanced-systems.ts:985` |

## Trace

Records carry `shockId`, `category`, `status`, start/expiry dates, `severity`,
`priceMultiplier`, `rationingPct`, `substitutes`, `affectedProductCategories` and
resolved `affectedProductIds`. Expiry is per-record via `expireSupplyShocks`
(`supply-shocks.ts:99-108`).

## What works

- Real commodity-specific records bound to products from the catalog.
- Duration is seeded and within the catalog band.
- Records expire on their own date, so a past shortage cannot tax quotes forever.

## What is broken

- `severity` and `severityOverride` are stored but never read by
  `supplyShockPriceMultiplier` (uses `record.priceMultiplier` only,
  `supply-shocks.ts:118-122`) or by `supplyShockRationingPct` (uses
  `rationingPct`, `:147-152`). No caller passes `severityOverride` either. A
  "magnitude" field with no effect is a hidden-state trap: the agent sees a
  severity that does not price anything.

## Fix

Either fold severity into the effective multiplier/rationing
(`1 + (multiplier-1)*severity`) in `supplyShockPriceMultiplier` and
`supplyShockRationingPct`, or delete `severityOverride` and document `severity`
as display-only.

## Evidence class

source-verified.
