# Stage 3 — Calendar windows (bloom-calendar)

**Status: working.** Nectar season and wildflower windows are date-bounded and consulted by the simulation.

## Design intent

`lat.md/catalog-domains.md` says catalogs are the data contract; prompt §3.3 requires nectar season start/end and `FORAGE_CUT_NECTAR_WINDOW_DAYS` to be real, visible and date-bounded.

## What works

- `createApiarySystem` reads `rules.nectar_season_start_day/end_day` directly from the catalog (`src/farmbench/engine/bees.ts:712-716, 735-737`); the shipped values are day 60–240 (`catalog/data/apiary/apiary.json:14-15`).
- `APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts:251-280`) defines four month/day windows; `apiaryBloomActive(day)` (`bees.ts:466-475`) resolves them into run-day ordinals and is called in the daily tick (`bees.ts:936,1131`).
- `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`apiary-quality.ts:692`) is enforced at `:710-715`: a cut within 45 days returns `nectarMultiplier 0.7, blooming:false`.
- `daily_nectar_flow_kg = 0.08` (`apiary.json:16`) is consumed at `bees.ts:956`.

## What is broken / missing

- The 30-day-per-month approximation in `apiaryBloomActive` (`bees.ts:469-470`) shifts the published calendar dates by up to a few days relative to the real calendar.
- The gap factor `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` is inside the seam branch only (`bees.ts:934-937`), so outside a field seam the calendar does not bound nectar.
- No read tool publishes the calendar windows themselves (see stage 1).

## How to fix

Use the canonical calendar conversion (`core/calendar.ts`) for window bounds; apply the gap factor unconditionally; expose the windows through a `get_bloom_calendar` read tool.
