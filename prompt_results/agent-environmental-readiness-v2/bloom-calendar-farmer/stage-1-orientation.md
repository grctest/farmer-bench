# Stage 1 — Orientation (bloom calendar)

## Intent

`lat.md/crops.md`, `lat.md/catalog-domains.md` and `lat.md/land-water.md` intend that the agent sees the bloom calendar, crop bloom stage and current nectar window through `get_apiary_quality`, `get_field_status` and observation.

## Verified implementation

- `projectApiaryBlocks` publishes `inBloom: apiaryBloomActive(clock.day)` (`observe-views.ts:2300`) and a `bloomCalendar` array with `startDay`/`endDay`/`active` (`:2355-2366`). `source-verified`.
- `forageIndex` is published (`:2341-2354`), reflecting the bloom gate. `source-verified`.

## Verdict

**Partial.** There is no `lastForageCutDay`, `cutBlackoutUntilDay` or `nectarWindow` field in observation (grep: zero matches). An agent sees low nectar but not that a mowing decision caused it. Finding **F2** (MEDIUM).

## Fix

Add `nectarWindow: { bloomActive, cutBlackoutUntilDay, basis }` to the apiary/field observation, derived from `field.lastForageCutDay` and `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`apiary-quality.ts:746`).
