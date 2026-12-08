# Stage 3 - Reading validity

Confirm an imagery order's `validUntilDay` is derived from its ordered date and revisit band.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Expiry = ordered date + revisit days | Pass | `engine/imagery.ts:195-198` -> `addInfoDays` | source-verified |
| Revisit band per product | Pass | `IMAGERY_PRODUCTS` `revisitDays` 14/7/7 (`imagery.ts:24-46`) | source-verified |
| Full dated expiry | Pass (new orders) | `imageryExpiry` uses `validUntilYearIndex ?? orderedYearIndex` (`imagery.ts:87-92`) | source-verified |
| Year carry handled | Conditional | `validUntilYearIndex` is optional; fallback drops the year | source-verified |
| Fresh predicate | Pass | `imageryFresh` -> `infoNotExpired` (`imagery.ts:95-101`) | source-verified |
| Prescription refuses stale | Pass | `applyImageryPrescription` `PRECONDITION_FAILED` (`imagery.ts:273-283`) | source-verified |

## Trace

- `orderImagery` computes `expiry = addInfoDays(infoDate(year, day), profile.revisitDays)` and stores both `validUntilDay` and `validUntilYearIndex` (`imagery.ts:195-208`).
- `imageryDaysToExpiry` is `compareInfoDates(expiry, current)`, so it is positive before expiry, zero on the expiry day and negative after.
- Defect (see F-09-02): `imageryExpiry` falls back to `orderedYearIndex` when `validUntilYearIndex` is absent. An order placed late in a year whose revisit crosses the year boundary would then report an expiry in the *past* year, i.e. an immediately stale reading. New orders always set the field, so this affects only persisted/legacy records.
- No hidden truth is stored; the reading is a noisy, bounded estimate.
- Correction (enhancement pass, NEW-01): "Year carry handled" is worse than conditional. `assertImageryState` compares day-of-year only (`invariants-extra.ts:1695`), so a cross-year order (`validUntilDay < orderedDay`) is rejected by the dispatcher as `INVARIANT_VIOLATION` (`dispatcher.ts:1518-1534`); the year-aware expiry is never allowed to persist. See findings-and-fixes NEW-01.
