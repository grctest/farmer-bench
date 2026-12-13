# Stage 4 - Settings and calibration

Verdict: **Partially functional** (source-verified). Finding GB-06 (Medium).

## Claim under test

Bin prep is a real timed action: sweep, bait and aeration check cost 2,500c and two owner hours and stay fresh 180 days. The 0.6 prepped / 0.45 baited / 1.0 unprepped multipliers are consumed at Night from persisted state, freshness decays from the recorded day, rebaiting is reachable and resets the clock, and a caller cannot claim a prepped bin the state does not support.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Constants | `storage-logistics.ts` 343-352: `BIN_PREP_FRESH_DAYS` 180, multipliers 0.6/0.45/1.0, `BIN_PREP_COST_CENTS` 2500, `BIN_PREP_OWNER_HOURS` 2, `BIN_PREP_EMPTY_FRACTION` 0.02 | source-verified |
| Prep handler | `storage.ts#prepBin` 814-980: structure must exist and be bushel-capacity, must be empty-ish, `INSUFFICIENT_FUNDS`, 16-hour owner cap, one balanced `storage`/`cash` post, stamps year/day/baited, charges 2 owner hours; same-year repeat returns `alreadyPrepped` with zero cost/hours | source-verified |
| Bait | `manage_storage action='bait'` -> `baitStoragePests` (storage-logistics.ts 525+), cost posted in the handler | source-verified |
| Night consumption | `market-system.ts` 630-645 multiplies the prep factor into the shrink path | source-verified |
| Freshness decay | `binPrepSpoilageMultiplier` requires `binPrepStampMatchesYear` and <=180 elapsed days | source-verified |
| Observability | `StorageObservation.prepFreshDaysRemaining` (observe.ts 1581); `manage_storage action='bin_prep_status'` (storage.ts 979-1016) | source-verified |
| No caller claim | Prep stamp is written only by `prepBin`; input cannot set it | source-verified |

## GB-06 (Medium): published freshness says 180 days, the Night multiplier resets at the year boundary

`binPrepStampMatchesYear` (`storage-logistics.ts` 654-680) returns false whenever `lastBinPrepYearIndex !== clock.yearIndex`, before checking the 180-day window. So a prep on day 300 protects only 65 days, while `binPrepFreshDaysRemaining` (722-755) computes the absolute ordinal difference and would report 105 days remaining on day 10 of the next year. The status view and the settlement disagree, and the "180-day fresh" prep advertised to the agent is silently shorter late in the year.

Fix: use one rule - either carry the stamp across the year boundary for the full 180 days in both functions, or publish the year-boundary cut in `binPrepFreshDaysRemaining` and the tool description. Positive regression: a day-300 prep still reduces spoilage on day 10 of the next year if the 180-day rule is chosen. Negative: a 200-day-old prep prices as unprepped in both views.

## Notes

- Re-prepping in the same year is idempotent and free (no double charge); a new year allows a fresh paid prep.
- Prep applies only to bushel-capacity bins, as intended.
