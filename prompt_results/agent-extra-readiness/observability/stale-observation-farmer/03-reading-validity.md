# Stage 3 - Reading validity

Is an imagery order's `validUntilDay` derived from its ordered date and revisit band?

## Contract

`lat.md/crops.md#Precision imagery and decision support`: each product has a
revisit band; a reading is usable until it expires; `applyImageryPrescription`
refuses a stale order.

## What the source shows (verified)

- Product revisit bands: `IMAGERY_PRODUCTS`
  (`src/farmbench/engine/imagery.ts:24-46`): satellite NDVI 14 days, drone
  thermal 7, drone RGB 7.
- On order: `expiry = addInfoDays(infoDate(clock.yearIndex, clock.day),
  profile.revisitDays)` and both `validUntilDay` and `validUntilYearIndex` are
  stored (`imagery.ts:195-208`). The derived date is therefore order date plus
  the product band, with correct year wrap.
- Readers: `imageryExpiry` (`:86-92`), `imageryFresh` (`:94-101`, delegates to
  `infoNotExpired`), `imageryDaysToExpiry` (`:103-109`, positive before expiry,
  0 on the expiry day, negative after).
- State invariant `assertImageryState` checks the expiry is not before the
  order date on absolute days and that `validUntilDay` is 1..365
  (`src/farmbench/engine/state/invariants-extra.ts:1845-1893`).

## Defect

- **SO-03 (Low)** - when `validUntilYearIndex` is absent (legacy orders,
  `imagery.ts:77-78`), `imageryExpiry` falls back to `orderedYearIndex`
  (`:88-91`). An order placed near year end whose revisit wraps into the next
  year is then treated as expiring **in the order year**, i.e. already stale;
  `assertImageryState` uses the same fallback and would reject such a record.
  New orders always store the year, so only restored legacy state is affected.

## Verdict

**Derived correctly for new orders**, with a legacy year-boundary fallback
defect.
