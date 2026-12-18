# Stage 3 - Calendar windows

Question: are the nectar season and bloom windows real, visible and
date-bounded, and does `FORAGE_CUT_NECTAR_WINDOW_DAYS` bound the blackout?

## What works (source-verified)

- `APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts` 471-502): dandelion
  Apr 15-May 20, white/alsike clover Jun 1-Jul 15, sweetclover/alfalfa
  Jun 20-Aug 10, goldenrod/aster Aug 25-Oct 15.
- **Previous H1 is fixed.** `apiaryBloomActive` (`bees.ts` 674-684) converts
  month/day through `core/calendar.ts#runDayFromCalendarDate` (113-134, real
  month lengths, March origin, no leap), with wrap-around comparison. The
  `bloomCalendar` observation uses the same helper (`observe-views.ts`
  4448-4462). Old mapping: April 15 -> day 105; now day 46.
- `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`apiary-quality.ts` 894) bounds the
  post-cut dearth in the tick, the observation and the projection.
- The apiary catalog's `nectar_season_start_day`/`end_day`/`daily_nectar_flow_kg`
  (`apiary.json` 14-16) are live: they drive nectar-season length, winter phase
  count, daily flow, feed ETA, contract offers and the honey auction gate.

## Gaps for an agent

- **The two calendar authorities disagree.** Catalog season is days 60-240
  (Apr 29-Oct 26); the bloom calendar is days 46-229 (Apr 15-Oct 15). Flow is
  zero for the first 14 dandelion days and continues 11 days past the last
  window (R-L4; `bees.ts` 1079-1081).
- **Wrap-around is handled four ways:** the season-length math wraps, the
  colony membership test does not, the feed action wraps, and the sale/contract
  readers reject a wrapped season (R-L3; `bees.ts` 1056-1081,
  `registry-livestock-bees-actions.ts` 388-399, `registry-livestock-sales.ts`
  580-603, `registry-apiary-contracts.ts` 242-252). Current 60/240 masks it.
- **The calendar is still a source constant**, not part of the apiary catalog
  or its provenance hash (R-M3; `ApiaryCatalogSchema` 563-605).
- **Constants are uncalibrated literals:** gap 0.55, cut window 45, drought
  threshold 0.6, bloom bonus 1.25 (R-L9).
- The prompt's named focus doc `lat.md/catalog-domains.md` has no apiary/bloom
  section; the apiary catalog is described in `lat.md/catalog-loaders.md`.

## Verdict

**Real and visible, but not one authority.** The phase error is gone and the
windows are date-bounded; the season gate, the calendar and the catalog still
describe three different years.
