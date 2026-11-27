# Findings and fixes — bloom-calendar farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F1 — MEDIUM — Bloom-crop mowing is not reachable through the public tool

The blackout stamp is written only by `src/farmbench/tools/registry/field-work.ts:1152-1153` (`manage_field action=cut`) and `src/farmbench/engine/forage.ts:375-376`. The `cut` action gates on `pastureAcres > 0` and `standingKgHa × pastureAcres × 0.8 >= 100` (`field-work.ts:1114-1124`), so a pure blooming cash crop (canola, sunflower, potato) cannot be mown by the agent, even though `bloomBonusForField` accepts those `BLOOM_CROPS` ids.
**Fix:** add `manage_field action=mow_bloom` that stamps `lastForageCutDay` for any field with a standing blooming crop and posts the same nectar consequence, or let `terminate`/`mulch` work orders write the stamp on completion.

## F2 — MEDIUM — Cut blackout window is not observed

`observe-views.ts:2295-2322` publishes `forageIndex` and `bloomCalendar[{startDay,endDay,active}]` but not `lastForageCutDay` or `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45`. An agent sees low nectar but not that a mowing decision caused it.
**Fix:** add `nectarWindow: {bloomActive, cutBlackoutUntilDay, basis}` to the apiary/field observation.

## F3 — LOW — Honey grade independent of bloom

`honeyGrade` (`apiary-quality.ts:123`) uses moisture/purity/smoke/crystallization; `registry-apiary-harvest.ts:225-250` ignores caller weather/grade args. Bloom affects quantity and cash, not grade directly.
**Fix:** document the indirect storage-purity route or derive purity from the bloom source at harvest with one authority.

## F4 — LOW — Calendar day conversion uses 30-day months

`apiaryBloomActive` (`bees.ts:565-566`) converts month/day with `(month-1)*30 + day`, so "Apr 15" is run day 105 while the engine calendar uses month lengths elsewhere. Windows are internally consistent with observation (which uses the same math), but they do not match real dates.
**Fix:** use the calendar month-offset table from `src/farmbench/core/calendar.ts` in both places.

## Working mechanics

`APIARY_BLOOM_CALENDAR` loaded and live (`calibrated-livestock.ts:264`, `bees.ts:562`, `observe-views.ts:2311`); `bloomBonusForField` reaches daily gain (`apiary-quality.ts:754`, `bees.ts:1061`); catalog nectar season/flow (`apiary.json:14-16`, `bees.ts:877,1107`); real cut→dearth health drain (`apiary-quality.ts:746`, `bees.ts:1126`); `harvestCapacity`/grade/cash settlement (`registry-apiary-harvest.ts:153,225`).
