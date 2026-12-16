# Findings and fixes - sprayers and application

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-03-01 - Medium - Pesticide storage shelf life is truncated at the crop-year boundary

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide`
  (`expiryYearIndex: clock.yearIndex`, `expiryDay: Math.min(365, clock.day + shelfLifeDays)`).
- Caller chain: `manage_sprayer action=inventory` -> record ->
  `storageEfficacyFactor` (reads `expiryYearIndex * 365 + expiryDay`).
- Before/after: product stored on day 300 with a 365-day shelf life is treated
  as expired on day 365 (65 days later); the intended expiry is day 300 of the
  next crop year.
- Ledger/NAV: efficacy factor drops toward 0.5 early, so sprays lose efficacy
  without the storage time actually elapsing.
- Fix: roll the expiry with `addInfoDays({yearIndex, day}, shelfLifeDays)` and
  store both fields from the returned info date.
- Regressions:
  - Negative: store on day 300 with 365-day life, advance to day 10 next year,
    assert the factor is still 1.
  - Positive: store on day 10 with a 5-day life, advance 6 days, assert the
    factor has decayed.

### F-03-02 - Medium - Pollinator notice ids are recycled from list length

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`
  (`POLL-<year>-<day>-<field>-<notices.length>`).
- Caller chain: `manage_sprayer action=notify`.
- Before/after: after the 12-notice cap rolls, a new notice can take an id that
  an earlier (dropped) notice used. Notices also are not deduped by field/day.
- Fix: derive the id from year/day/field/apiary only (one notice per field per
  day), or allocate a persisted high-water sequence.
- Regressions:
  - Negative: notify the same field twice in one day, assert one record.
  - Positive: notify on a second day, assert a distinct id.

### F-03-03 - Low - Cold exposure is charged to out-of-service sprayers

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- Before/after: a tractor-fed sprayer (`winterExposureEligible`) held in the
  shop still loses condition each freezing night.
- Fix: skip `outOfService` machines.
- Regressions: Negative: out-of-service sprayer loses condition on a freeze.
  Positive: after the fix, laid-up or in-shop machines take none.
