# Stage: stored quality, perennials and rotation memory

Docs: `lat.md/crop-operations.md` (Hauling and storage), `lat.md/crops.md`
(Crop quality and rotation memory; Orchard and perennial husbandry),
`lat.md/crop-operations.md` (Quality grading).

## What persists correctly

### Stored lot ageing uses one ordinal
`advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:1218`) computes
`currentOrdinal = clock.yearIndex * 365 + clock.day` (`:1223`) and compares it with
`storedYearIndex * 365 + storedDay` for flowers (`:1241`), grain/produce (`:1330`)
and forage. Both sides are one-based, so day 365 year 0 to day 1 year 1 is exactly
one elapsed day. A lot stored in December keeps ageing in January instead of
seeing a negative elapsed value; the cumulative loss is capped at 0.95 and
zero-quantity lots are dropped as documented (`lat.md/crops.md:71`).

### Perennial age and history are year-indexed
`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1470-1519`)
derives age from `clock.yearIndex - establishedYearIndex + 1`, uses the
year-aware prune-season helper, and draws its small noise on an RNG phase that
folds `yearIndex` (`rngPhaseCoordinate`, `:1510-1516`). `recordBlockYield`
(`:649-689`) de-duplicates one real and one advisory entry per year and keeps
`MAX_BLOCK_YIELD_HISTORY` entries, so history is bounded but accumulated, not
reset.

### Rotation memory is bounded by seasons, not by year index reset
Field and zone histories are keyed by crop year and clipped to the last four
seasons (`lat.md/land-water.md:61`), and `withFieldHistoryOncePerCropYear`
prevents a duplicate for one year. A new year adds a row; it does not clear the
series.

## What is off

### `bearsWithinHorizon` is off by one
`perennialBlockView` (`perennial-blocks.ts:1528-1603`) computes
`yearsToBearing = max(0, bearingAgeYears - ageYears)` and
`bearsWithinHorizon = yearsToBearing <= horizonYears` (`:1557-1559`) with
`PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1` (`:111`). A block that first
bears in year 1 has `yearsToBearing === 1` and is reported as bearing within a
one-year horizon, although a 365-day attempt ends before that harvest. The flag is
advisory (field status / `get_perennial_status`) but overstates reachability. See
MYF-05.

### Upkeep debt clock restarts at the year boundary
Not a perennial, but the same "does the clock carry a year" question: see
`stage-certification-lease-upkeep.md` and MYF-02.
