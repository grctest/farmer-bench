# Stage 3 - Persistence

**Contract:** does the climate state advance across years with wet/dry persistence and whiplash
suppression?

**Result:** yes. A regime is a persisted record with a multi-year duration; when it expires the next
candidate is drawn and suppressed to neutral if it would form a dry-wet-dry or wet-dry-wet triple,
history is bounded to 12, and the roll happens on the tick that crosses the boundary. Whiplash
suppression ignores heat/cool identity, and a suppressed record carries a regime id the catalog does
not contain. No runtime probe was run.

## Source chain

- `advanceClimateState` (`src/farmbench/engine/weather.ts:1224-1275`):
  - `activeStillRunning` compares `endsYearIndex`/`endsDay` with the clock (`weather.ts:1230-1237`);
  - history appends the expired regime and slices to 12 (`weather.ts:1239-1242`);
  - a candidate is built by `climateRegimeStateForYear` (`weather.ts:1248-1254`);
  - the whiplash check maps history's last two kinds plus the candidate through
    `climateToWeatherRegime` and calls `isWhiplashSequence` (`weather.ts:1255-1262`);
  - a whiplash is replaced by a neutral record with `regimeId: 'climate-neutral'`
    (`weather.ts:1263-1271`).
- `createClimateSystem` (`weather.ts:1288-1347`) runs before the scheduler and calls
  `advanceClimateState` every tick, so an expired regime cannot reach the scheduler.
- `isWhiplashSequence` (`src/farmbench/engine/calibrated-weather.ts:95-109`) detects only
  `dry->wet->dry` and `wet->dry->wet`, skipping `normal` middles; `coherentRegimeSequence`
  (`calibrated-weather.ts:112-130`) is the array form used by the unused `climateRegimeSequence`.
- Catalog durations: `min_years`/`max_years` per row (`src/farmbench/catalog/data/climate/regimes.json`), applied at `weather.ts:1186-1198`.

## What works

- Persistence across years is real: the record persists until `endsYearIndex/endsDay`, and the
  history carries expired regimes.
- Suppression has one authority on the live path (persisted history), replacing the old dual pass
  that inspected different triples (`weather.ts:1243-1247`).
- History is bounded, so state does not grow without limit.
- The year-boundary roll is ordered before the scheduler, so work on the boundary tick sees one regime.

## What is broken or missing

1. **C-03 - heat/cool identity is lost.** `climateToWeatherRegime` maps `heat -> dry` and `cool ->
   wet` (`weather.ts:1035-1042`). So `drought -> heat` (dry -> dry) is never suppressed though the
   baseline jumps, `wet -> cool` is never suppressed, and `wet -> heat -> wet` *is* suppressed to
   neutral even though heat is a temperature regime, not a drought. The live path and the test-only
   `climateRegimeSequence` can disagree.
2. **C-08 (new) - suppressed regime id is not catalog-backed.** The suppression writes
   `regimeId: 'climate-neutral'` (`weather.ts:1263`), but the catalog row is `climate-normal`
   (`src/farmbench/catalog/data/climate/regimes.json`). `get_climate` looks the definition up by
   `regimeId` (`advanced-systems.ts:2710-2714`), so it returns `definition: null` in exactly the
   suppressed years.
3. **C-02 - multi-year helpers have no production caller.** `weatherYearFor`
   (`weather.ts:1680-1700`), `weatherYear` (`weather.ts:1672-1678`) and `climateRegimeSequence`
   (`weather.ts:1051-1075`) are only reached from tests; the live path resolves one day at a time
   through `weatherForStateRead`.
4. **A scored 365-day run sees at most one boundary.** Year zero's regime lasts 1-5 years, and a
   one-year run ends as the clock rolls into year 1; persistence and suppression across several
   years are not exercised in the scored horizon (see `07-profit.md`).

## Fix

- C-03: keep a two-dimensional label `{ precip: wet|normal|dry, temp: hot|normal|cool }` and define
  whiplash on the precipitation dimension only (or explicitly allow heat/cool flips); apply the same
  function in `advanceClimateState` and `coherentRegimeSequence`.
- C-08: use the catalog's neutral id (or `catalog.regimes.find(r => r.kind==='neutral')?.id`) when
  suppressing.
- C-02: either route the outlook tool through `climateRegimeSequence`/`weatherYearFor`, or mark
  them as advisory/test helpers with `@lat` notes so there are not two plausible authorities.

## Regression scenarios

- **Positive:** `drought -> heat -> drought` is suppressed on the precipitation dimension, while
  `heat -> neutral -> cool` is not treated as a wet/dry whiplash; a suppressed year still returns a
  catalog definition from `get_climate`.
- **Negative:** `drought -> neutral -> wet` is suppressed exactly as today, and a seed with no
  whiplash triple returns identical regimes and hashes.
