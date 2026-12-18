# Findings and fixes - multi-year continuity farmer

Ranked by severity. Evidence classes: `runtime-probed`, `source-verified (file:line)`, `historical`.

## MY-1 - MEDIUM - Deferred-upkeep age restarts at the crop-year boundary

- **Evidence class:** `runtime-probed` + `source-verified`
- **Where:** `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` (`upkeep.ts:354-366`), `#deferUpkeepItem` (`upkeep.ts:154-160`), `#postUpkeepTimeWeightedAccrual` (`upkeep.ts:387-405`); writer `src/farmbench/tools/registry/finance.ts:969-977`; bound `src/farmbench/engine/state/invariants-extra.ts:1324-1327`.
- **What:** `UpkeepItem.deferredFromDay` stores `clock.day` (day-of-year, invariant-bounded 1..365). The time-weighted debt subtracts it from `clock.day`, clamped at 0. After day 365 -> day 1 the difference is negative, so the deferral age resets to zero.
- **Runtime evidence (seed 1):** an item deferred on day 300 with 10 debt points scores 90 points at day 360, and 0 points at day 5 of year 2. A true 65-day deferral is `deferredDebtPoints(10, 65) = 100`. The item itself survives the boundary unchanged (`deferredFromDay: 300`); only its age is lost.
- **Why it matters:** the prompt's explicit continuity target "upkeep debt" is under-charged (100 cents per debt point-week) and the asset-value haircut (`assetDebtHaircutPct`, up to 30%) is understated for every item deferred across a year boundary, biasing multi-year NAV upward versus a one-year run.
- **Exact fix:** add `deferredFromYearIndex?: number` (or persist `deferredFromAbsoluteDay`) on `UpkeepItem`; write it in `deferUpkeepItem` from the full `SimClock` (change its signature to take the clock, or pass `absoluteRunDay(yearIndex, day)`); compute age as `absoluteRunDay(clock.yearIndex, clock.day) - absoluteRunDay(deferredFromYearIndex, deferredFromDay)`; update the invariant to accept a year index and keep the legacy day-only fallback for old snapshots. Pass the clock into `upkeepTimeWeightedDebtPoints` / `postUpkeepTimeWeightedAccrual`.
- **Positive regression:** defer on day 300 of year 1, advance to day 60 of year 2, assert debt points reflect ~125 deferred days (not 60).
- **Negative regression:** same-year deferral (day 10 -> day 40) keeps the current value exactly; an old snapshot without the year field keeps today's day-only behavior.

## MY-2 - MEDIUM - Perennial payback/horizon view is pinned to one crop year

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS` (`perennial-blocks.ts:110`), consumed by `#perennialBlockView` (`perennial-blocks.ts:1555-1558`) for `horizonYears`/`bearsWithinHorizon`.
- **What:** the horizon is `Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 regardless of the attempt length. In a 2-3 year run a block bearing in year 2 is still reported as beyond the horizon.
- **Why it matters:** advisory only (no settlement reads it), but it is the gate an agent uses to decide whether to establish a perennial block - exactly the multi-year decision this prompt exercises.
- **Exact fix:** thread the attempt horizon (e.g. `horizonDays`/`horizonEndAbsoluteDay`) into `perennialBlockView`, compute `horizonYears = max(1, ceil(horizonDays / 365))`, and default to `PERENNIAL_RUN_HORIZON_YEARS` when absent so one-year views do not change.
- **Positive regression:** 2-year horizon with a 2-year bearing age reports `bearsWithinHorizon: true`.
- **Negative regression:** 1-year horizon keeps `false` and the view remains non-hashed (no state/hash change).

## MY-3 - LOW - Base weather repeats every crop year

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/weather.ts#dailyWeather` (`weather.ts:419+`; draws at `433-435, 462, 478, 482, 540`, convective cells `389-394`), `#weatherYear` (`1698-1705`), `#weatherYearFor` (`1707-1727`).
- **What:** every stochastic weather component is addressed by `(seed, stream, day, ...)` with no year index, and `weatherYearFor` pins the regime year to `climate.regime.startedYearIndex` for the whole emitted path. Year 2 repeats year 1's base path for the same seed; only regime shifts and state-dependent effects differ.
- **Why it matters:** a 2-3 year continuity test cannot separate seasonal luck from regime effects, and "weather varies year to year" is not true for the base draw. It is not a rollover bug.
- **Exact fix (choose one, deliberately):** (a) fold `yearIndex` into the phase coordinate for weather draws (`rngPhaseCoordinate(yearIndex, 'day', 'weather', ...)`) - a comparability-breaking change requiring golden/reference regeneration; or (b) document the repeat as intentional and add an opt-in `weatherYearSaltEnabled` run-config flag for multi-year realism scenarios only, leaving default hashes frozen.
- **Positive regression (b):** with the flag on, year 2 day 100 differs from year 1 day 100; **negative:** with it off, the reference-year hash is byte-identical.

## MY-4 - LOW - `missedNoticeRecurrenceDay` mixes day-of-year and absolute-day coordinates

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` (`lease-shared.ts:26-33`); callers `lease-engine.ts:1661` and `tools/registry/leases.ts:242`.
- **What:** `termEndDay <= 365 ? LEASE_NOTICE_DAY : termEndDay + LEASE_NOTICE_DAY` treats small inputs as day-of-year and large inputs as absolute days, returning a day-of-year in the first case and an absolute day in the second.
- **Why it matters:** current callers happen to pair it with a `renewalYearIndex`, so nothing breaks today; a future caller passing an absolute first-year day gets a past day-of-year.
- **Exact fix:** rename to `nextTermNoticeDayOfYear()` and always return `LEASE_NOTICE_DAY`, or change the signature to `(yearIndex, day)` and return `{ yearIndex, day }`. Add a doc comment stating the coordinate.
- **Positive regression:** passing an absolute first-year day still yields the next term's day-185 deadline; **negative:** day-of-year callers are unchanged.

## Stale references

None: every source symbol named by the prompt resolved in the current tree. `applyProportionalFieldEffect` is prompt-06 territory and is a private helper in `zone-commit.ts:90` (exists, intentionally unexported).

## Resolved since the previous report

No prior finding was re-reported as fixed; the previous three open findings (upkeep, perennial horizon, weather repeat) still reproduce in the current tree, and the lease coordinate hazard is kept as MY-4.
