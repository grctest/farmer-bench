# Stage 3 — Calendar windows (bloom-calendar farmer)

**Purpose.** Are nectar season start/end and `FORAGE_CUT_NECTAR_WINDOW_DAYS` real, visible and date-bounded?

## What works

`APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts:265-294`) defines four month/day forage windows (dandelion, white/alsike clover, sweetclover/alfalfa, goldenrod/aster), re-exported from `bees.ts:2-7` and published in `ApiaryObservation.bloomCalendar`. Catalog nectar season is live and calibrated: `nectar_season_start_day=60`, `nectar_season_end_day=240`, `daily_nectar_flow_kg=0.08` (`apiary.json:14-16`); `createApiarySystem` gates nectar flow on `inNectarSeason` (`bees.ts:881-883,1109`). `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`apiary-quality.ts:746`) bounds the cut blackout and is consulted at `apiary-quality.ts:764-775`.

Runtime probe: `apiaryBloomActive(105) === true` (dandelion), `apiaryBloomActive(151) === true` (clover), `apiaryBloomActive(285) === true`, `apiaryBloomActive(288) === false`. Windows are bounded and internally consistent. `source-verified` + `runtime-probed`; design intent in `lat.md/livestock.md#Apiary` and `lat.md/catalog-domains.md`.

## What is broken / missing

**OPEN F4 (LOW) — flat 30-day month conversion.** `(month-1)*30 + day` maps "Oct 15" to day 285 rather than the true ordinal 288; the drift grows through the year and diverges from the real-day season window. Both the simulation gate and the published calendar share the same helper, so they agree with each other but not with the season clock or crop GDD calendar. `runtime-probed`.

**Resolved (previous run):** "catalog nectar fields not live" — they are live (`bees.ts:858-883,1112`). No longer reproduces.

## How to fix

Add `monthDayToOrdinal(month, day)` to `core/calendar.ts` using real month lengths and use it in `apiaryBloomActive` (`bees.ts:570-571`) and `projectApiaryBlocks` (`observe-views.ts:2087-2088`), so calendar windows and the season clock share one ordinal basis.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Windows real and date-bounded, but 30-day months drift. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
