# Stage 3 - Calendar windows

## What works (source-verified)

- `APIARY_BLOOM_CALENDAR` is four windows (dandelion Apr 15-May 20, white/alsike clover Jun 1-Jul 15, sweetclover/alfalfa Jun 20-Aug 10, goldenrod/aster Aug 25-Oct 15) with wrap-around handling.
- `apiaryBloomActive(day)` is called by the colony tick, and the apiary catalog's `nectar_season_start_day`/`end_day`/`daily_nectar_flow_kg` drive the nectar season length, winter phase count and daily flow (`bees.ts` lines 1068-1315).
- `FORAGE_CUT_NECTAR_WINDOW_DAYS` (45) bounds the post-mow dearth for forage strips.

## Gaps for an agent

- **Flat 30-day months with no March offset.** `apiaryBloomActive` computes
  `(month - 1) * 30 + day` and compares it with the run day, which runs March 1 -> February 28/29. For a mid-year window this is ~58-59 days late: April 15 maps to run day 105 instead of 46 (March 31 + April 15), and June 1 to 151 instead of 93. The wildflower windows are therefore badly out of phase with the real calendar and with crop bloom (High).
- The calendar rows are hard-coded, not read from the catalog, so an operator cannot adjust them.

## Fix

Convert each window with the engine's real calendar helpers (`runDayFromCalendarDate` / `monthDayToOrdinal`) and compare against the run day directly; add a test that April 15 maps to the same run day as `calendarDateFromRunDay`.

## Verdict

**Functional in structure, wrong in phase.**
