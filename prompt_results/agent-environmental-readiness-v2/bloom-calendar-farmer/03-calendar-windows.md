# Calendar windows

## Scope

nectar season start/end and `FORAGE_CUT_NECTAR_WINDOW_DAYS`; are bloom windows real, visible, and date-bounded?

## What works

- The calibrated bloom calendar is a real, date-bounded TS authority: `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` holds four windows — dandelion Apr 15–May 20, white/alsike clover Jun 1–Jul 15, sweetclover/alfalfa Jun 20–Aug 10, goldenrod/aster Aug 25–Oct 15. `src/farmbench/engine/bees.ts#calendarMonthDayToRunDay` maps them through `src/farmbench/core/calendar.ts#runDayFromCalendarDate` to run days 46–81, 93–137, 112–163, 178–229. `evidence: source-verified, runtime-probed` (P1).
- The calendar uses real no-leap month lengths (`src/farmbench/core/calendar.ts` `MONTH_LENGTHS`), not flat 30-day months. The "flat 30-day months" caveat in the prompt's current-implementation note is **stale**; verified false. `evidence: source-verified, doc-verified (core-primitives)`.
- `apiaryBloomActive(day)` is live and consulted by the simulation: for unseamed colonies the tick multiplies nectar by `WILDFLOWER_GAP_FACTOR` (0.55) outside a window (`src/farmbench/engine/bees.ts`, `createApiarySystem`). `evidence: source-verified, runtime-probed` (P2).
- The catalog nectar season is live: `nectar_season_start_day: 60`, `nectar_season_end_day: 240`, `daily_nectar_flow_kg: 0.08` (`src/farmbench/catalog/data/apiary/apiary.json`). `inSeasonWindow` gates both nectar flow and winter rationing; the winter phase count is derived from the same window (`src/farmbench/engine/bees.ts#createApiarySystem`). `evidence: source-verified, doc-verified (livestock.md)`.
- `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` is live in the nectar calculation, not cosmetic (see `04-mowing-blackout.md`). `evidence: source-verified, runtime-probed` (P2).
- `get_observation` publishes the 4 calendar windows as `{startDay, endDay, active}` per colony. `evidence: runtime-probed` (P1).

## What is broken or missing

1. **[Medium] The nectar season window is not exposed anywhere.** Neither `get_apiary_quality` nor `get_observation` publishes `nectar_season_start_day`/`nectar_season_end_day`/`daily_nectar_flow_kg`; `nectarWindow` in the readouts only reports a field-level bloom/blackout state. An agent cannot see when the 181-day nectar season opens or closes (day 60 → 240) except by inferring it from the wildflower windows. `evidence: source-verified, runtime-probed` (P1).
2. **[Low] Bloom windows are not named.** The observation `bloomCalendar` rows drop `forage`; no readout says which species is in bloom or when the next window opens. `evidence: runtime-probed` (P1).
3. **[Low] `fieldNectarWindow` adds a calendar gate the tick does not apply to a crop.** `bloomActive = !inBlackout && bonus.blooming && apiaryBloomActive(clock.day)` (`src/farmbench/engine/observe-views.ts#fieldNectarWindow`). A flowering crop inside the nectar season but outside the wildflower windows (days 82–92, 164–177, 230–240) reads `bloomActive:false` while the tick pays the full 1.25 benefit. `evidence: runtime-probed` (P3: day 85 readout false, tick 0.21040 kg/day; day 235 readout false, tick 0.13676 kg/day).
4. **[Low] `cutBlackoutUntilDay` is not year-normalised.** `cutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS` can exceed 365 (e.g. a cut on day 350 reports 395) because it is a raw run-day integer, not a calendar date or `(yearIndex, day)` pair. `evidence: source-verified` (`observe-views.ts#fieldNectarWindow`, `apiary-quality.ts#apiaryObservationProjection`).
5. **[Low] The `apiary:bloom` alert reports only "Outside calibrated bloom windows"** with no enabling tool, no window bounds and no next-open day, and it fires even when a seamed crop field is blooming. `evidence: runtime-probed` (P9).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
- Outcome: **Windows are real and date-bounded, but the nectar season window is invisible**; fix F4.
