# Findings and fixes - multi-year continuity farmer

## 1. MEDIUM - Deferred-upkeep age resets at the crop-year boundary

- Evidence: `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` (351-366) computes `currentDay - item.deferredFromDay` clamped at 0; `deferredFromDay` is set from `state.clock.day` (`src/farmbench/tools/registry/finance.ts:969`), a day-of-year with no year index. After day 365 -> day 1 the difference is negative and accrual restarts.
- Impact: a multi-year run under-charges upkeep debt and its asset haircut for any item deferred across the boundary - exactly the "upkeep debt" continuity the prompt targets.
- Fix: persist `deferredFromAbsoluteDay = yearIndex * 365 + day - 1` (or add `deferredFromYearIndex`) on `UpkeepItem`, and compute `upkeepTimeWeightedDebtPoints` on absolute days. Keep a fallback to the legacy day for old snapshots.
- Positive regression: defer an item on day 300 of year 1, advance to day 60 of year 2, assert debt points reflect ~125 deferred days.
- Negative regression: same-year deferral keeps the current value exactly.

## 2. MEDIUM - Perennial horizon is hard-coded to one crop year

- Evidence: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS` (line 110) is `Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1; `perennialBlockView` uses it for `yearsToBearing`/`bearsWithinHorizon`.
- Impact: in a 2-3 year attempt a block that bears in year 2 is still reported as beyond the horizon, misleading the agent about payback.
- Fix: thread the attempt horizon (or `horizonEndAbsoluteDay`) into `perennialBlockView` and use `ceil(horizonDays / 365)`, defaulting to the current constant when absent.
- Positive regression: a 2-year run with a 2-year bearing age reports `bearsWithinHorizon: true`.
- Negative regression: a 1-year run keeps `false` and identical hashes (the horizon is a view field, not state).

## 3. LOW - Base weather has no year coordinate

- Evidence: `src/farmbench/engine/weather.ts#dailyWeather` (419-483) draws with `uniform(seed,'weather',day,...)`; no `yearIndex` enters the coordinate, and `weatherYearFor` (1707-1727) pins the regime year for the whole path.
- Impact: year 2 repeats year 1's base weather for a given seed; only climate-regime shifts differ. A multi-year continuity test cannot distinguish seasonal luck from regime effects.
- Fix: fold `yearIndex` into the weather phase coordinate (e.g. `rngPhaseCoordinate(yearIndex,'day','weather',...)`) - a deliberate, golden-invalidating change - or document explicitly that the base year is repeated by design.

## 4. LOW - `missedNoticeRecurrenceDay` mixes day-of-year and absolute-day inputs

- Evidence: `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` (23-28): `termEndDay <= 365 ? LEASE_NOTICE_DAY : termEndDay + LEASE_NOTICE_DAY`. Callers pass `LEASE_TERM_END_DAY` (365) or `agreement.noticeDay` (a day-of-year), but the `>365` branch treats the input as absolute.
- Impact: a caller passing an absolute first-year day (<=365) gets a past day-of-year; only the paired `renewalYearIndex` saves current call sites.
- Fix: rename to `nextTermNoticeDayOfYear()` and always return `LEASE_NOTICE_DAY`, or take `(yearIndex, day)` and return an absolute day. Add a doc comment stating the coordinate.

## Verified as continuing correctly

- Clock rollover (`advancePhase`) and absolute-day conversions are exact and validated.
- Stored crop/flower quality ages by absolute ordinal across the boundary.
- Work-order pause aging uses the persisted year index; resume re-validates fresh state.
- Property tax is once per crop year via a persisted year stamp.
- Certification status derives from absolute-day ordinals.
- Climate regime is drawn per year index.
