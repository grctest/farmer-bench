# Findings and fixes — bloom-calendar farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | Bloom-crop mowing is not reachable through the public tool | `source-verified` | `tools/registry/field-work.ts:1192-1209,1237-1239` |
| F2 | **MEDIUM** | Cut blackout window is not observed | `source-verified` | `engine/observe-views.ts:2300,2341,2355-2366`; `apiary-quality.ts:746` |
| F3 | LOW | Honey grade independent of bloom | `source-verified` | `apiary-quality.ts:123`; `registry-apiary-harvest.ts:225-250` |
| F4 | LOW | Calendar day conversion uses 30-day months | `source-verified` | `bees.ts:565-566`; `observe-views.ts:2356-2357` |

### F1 — MEDIUM — bloom-crop mowing unreachable

The blackout stamp is written by `manage_field action=cut` (`field-work.ts:1237-1239`), but that action rejects any field with `pastureAcres <= 0` or `standingKgHa × pastureAcres × 0.8 < 100` (`:1201-1209`). A pure blooming cash crop (canola, sunflower, potato) cannot be mown, even though `bloomBonusForField` accepts those `BLOOM_CROPS` ids.
**Fix:** add `manage_field action=mow_bloom` that stamps `lastForageCutDay` for any field with a standing blooming crop and posts the nectar consequence, or let `terminate`/`mulch` work orders write the stamp on completion.

### F2 — MEDIUM — cut blackout not observed

`observe-views.ts:2300,2341,2355-2366` publishes `inBloom`, `forageIndex` and `bloomCalendar`, but not `lastForageCutDay` or `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45`. An agent sees low nectar without the causal mowing signal.
**Fix:** add `nectarWindow: { bloomActive, cutBlackoutUntilDay, basis }` to the apiary/field observation.

### F3 — LOW — grade independent of bloom

`honeyGrade` (`apiary-quality.ts:123`) uses moisture/purity/smoke/crystallization; `registry-apiary-harvest.ts:225-250` uses persisted quality. Bloom affects quantity and cash, not grade directly.
**Fix:** document the indirect storage-purity route or derive purity from the bloom source with one authority.

### F4 — LOW — 30-day month conversion

`apiaryBloomActive` (`bees.ts:565-566`) and the published `bloomCalendar` (`observe-views.ts:2356-2357`) both convert month/day with `(month-1)*30 + day`, so "Apr 15" = day 105 while the engine calendar uses real month lengths. Internally consistent but date-inaccurate.
**Fix:** use the month-offset table from `src/farmbench/core/calendar.ts` in both places.

## Previously reported, now fixed

**None.** All four prior findings remain open against current source.

## Working mechanics (no fix needed)

`APIARY_BLOOM_CALENDAR` loaded and live (`calibrated-livestock.ts:264`; `bees.ts:562`; `observe-views.ts:2355`); `bloomBonusForField` reaches daily gain (`apiary-quality.ts:754`; `bees.ts:1061`); catalog nectar season/flow (`apiary.json:14-16`; `bees.ts:877,1107`); real cut→dearth health drain (`apiary-quality.ts:746`; `bees.ts:1126`); `harvestCapacity`/grade/cash settlement (`registry-apiary-harvest.ts:153,215-259`); schema args merged by `input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`.
