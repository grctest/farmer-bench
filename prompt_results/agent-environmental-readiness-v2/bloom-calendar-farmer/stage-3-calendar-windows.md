# Stage 3 — Calendar windows (bloom calendar)

## Intent

`lat.md/catalog-domains.md` intends nectar season start/end and `FORAGE_CUT_NECTAR_WINDOW_DAYS` to be real, visible and date-bounded.

## Verified implementation

- Catalog fields `nectar_season_start_day`/`nectar_season_end_day`/`daily_nectar_flow_kg` are live: schemas (`catalog/schemas.ts:544`) and consumers (`bees.ts:854-877,1107`; `registry-apiary-contracts.ts:144,252`). `source-verified`.
- `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`apiary-quality.ts:746`) bounds the cut blackout (`:764-775`). `source-verified`.
- `APIARY_BLOOM_CALENDAR` windows are converted with `(month-1)*30 + day` both in `bees.ts:565-566` and in the published `bloomCalendar` (`observe-views.ts:2356-2357`). `source-verified`.

## Verdict

**Partial.** Windows are real and published, but they use 30-day months rather than the engine calendar's month-offset table ("Apr 15" = day 105, not the real ordinal). Observation and simulation agree with each other, so this is a calibration/date-fidelity issue. Finding **F4** (LOW).

## Fix

Use the month-offset table from `src/farmbench/core/calendar.ts` in both `apiaryBloomActive` and the observation projection.
