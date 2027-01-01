# 03 — Reading validity

## Scope

Confirm an imagery order's `validUntilDay` is derived from its ordered date and
the product's revisit band, and that the derived expiry is what the agent is
shown.

## What the docs promise

- `lat.md/crops.md#Precision imagery and decision support`: `IMAGERY_PRODUCTS`
  publishes satellite NDVI (14-day revisit), drone thermal (7 days) and drone
  RGB (7 days); `orderImagery` draws noisy bounded index estimates.
- `lat.md/information-programs.md#Information dating`: dated artifacts use the
  fixed 365-day algebra, and expiring-today items are still current.

## What the code does (source-verified)

- `src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS` (line 24) publishes
  `revisitDays` 14 (satellite) / 7 (drone thermal, drone RGB), plus
  `baseNoise` and `cloudRisk`.
- `src/farmbench/engine/imagery.ts#orderImagery` (line 142) computes
  `expiry = addInfoDays(infoDate(clock.yearIndex, clock.day), profile.revisitDays)`
  (lines 196–199) and stores the full dated expiry as
  `validUntilDay` + `validUntilYearIndex` (lines 200–210).
- `src/farmbench/engine/imagery.ts#imageryExpiry` (line 87) rebuilds the
  `InfoDate` (falling back to `orderedYearIndex` when
  `validUntilYearIndex` is absent);
  `imageryFresh` (line 95) delegates to `infoNotExpired`;
  `imageryDaysToExpiry` (line 104) returns
  `compareInfoDates(expiry, current)`.
- The readout (`get_imagery_status` at
  `src/farmbench/tools/registry/imagery.ts:75` and
  `observe-views.ts#imageryObservation:4868`) publishes both the raw
  `validUntilDay` and the derived `expiresAt` / `daysToExpiry` / `fresh`.

## Probe evidence (`--seed 1`)

- `probes/probe-01-tool-exposure.seed1.out`: satellite order on day 1 →
  `orderedYearIndex: 0, orderedDay: 1, validUntilYearIndex: 0,
  validUntilDay: 15, expiresAt: {yearIndex: 0, day: 15}, daysToExpiry: 14`.
- `probes/probe-04-action.seed1.out`: `drone_thermal` on day 1 (7-day
  revisit) → `confidence 0.9` and expiry day 1 + 7 = day 8.
- `probes/probe-02-date-arithmetic.seed1.out`: the order valid until day 15 is
  fresh on days 14 and 15 (`infoNotExpired` inclusive) and stale from day 16.
- `probes/probe-03-stale-alert-timing.seed1.out`: day 12 `daysToExpiry: 3`
  (no alert), day 13 `2` (alert), day 15 `0` and still `fresh: true`, day 16
  `-1` and `fresh: false`.

## Notes

- Because `infoNotExpired` is inclusive, a "14-day revisit" product is usable
  on the order day plus 14 calendar days (days 1..15). This is consistent with
  the documented inclusive boundary, not a discrepancy.
- **F4 (Low): legacy orders without `validUntilYearIndex`.** `imageryExpiry`
  falls back to `orderedYearIndex`, so a legacy order created near year end
  with a wrapped `validUntilDay` (e.g. ordered day 360, `validUntilDay` 10)
  resolves to year 0 day 10 → stale at day 361 (probe-02:
  `legacyWrappedNoYearField_expiry: {yearIndex: 0, day: 10}`,
  `legacyWrapped_freshAtDay361: false`). All orders written by `orderImagery`
  persist `validUntilYearIndex`, so this only affects pre-existing snapshots.

## Verdict

**Pass.** `validUntilDay` is derived from the ordered date and the product
revisit band, persisted with its year, and published to the agent as a full
dated expiry with a day count.



## Post-fix status (2026-12-31)

F4 is fixed: `imageryExpiry` infers the next crop year for legacy records with
no `validUntilYearIndex` when `validUntilDay < orderedDay`. Probe-02 post-fix
and the new unit test confirm `{yearIndex: 1, day: 10}` fresh at day 361.
