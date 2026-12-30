# 03 — Best time to engage (bloom window)

## Scope

Bloom windows derived from crop GDD/`pollinationSensitivity` or the catalog nectar season (days 60–240). Verify `pollinationOffers` publishes `startDay`/`endDay` overlapping the real bloom, that accepting before bloom and after the offer's `startDay` is possible, and that the bloom forecast and offer window are visible before committing.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Offer window derivation | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`: `startOffset = ceil((gddTarget * 0.5 - gddAccrued) / dailyGdd)`, `endOffset = ceil((gddTarget * 0.7 - gddAccrued) / dailyGdd)` | source-verified |
| Day bounding | local `boundedDay` clamps 1..365 | source-verified |
| Nectar-season fallback | `context.catalog.apiary.colony.nectar_season_start_day/end_day` = 60/240 (`src/farmbench/catalog/data/apiary/apiary.json`) | source-verified |
| Offer fields | `startDay`, `endDay`, `acres`, `requiredHives`, `cropId`, `fieldId`, `settlementRisk`, `observationOnly` | source-verified |
| Bloom forecast visible | `src/farmbench/engine/observe-views.ts#harvestExplainView` (`pollinationPct`), field `explain`/flowering forecast | source-verified |
| Pre-bloom accept gate | `manageApiaryContracts` rejects when `offer.observationOnly === true` or (`offer.yearIndex === clock.yearIndex && offer.startDay <= clock.day`) with `POLLINATION_WINDOW_ELAPSED` | source-verified |
| In-bloom handling | `settlementRisk: 'crop in bloom'` when `stand.stage === 'flowering'`; the offer is marked `observationOnly` when `startDay <= today` | source-verified |
| Window-elapsed label | `settlementRisk` becomes `'projected window elapsed'` when `endDay < clock.day` | source-verified |

## Trace

`manage_bees{action:'offers'}` builds one offer per pollination-sensitive non-failed stand. The start is 50% of GDD target and the end 70%, converted to days by today's GDD rate; the offer is `observationOnly` if that start is already today-or-past (the contract requires accepting strictly before `startDay`). A pre-bloom calendar offer (`POLL-<year>-60-240`) similarly lands inside the real nectar season and is acceptable before day 60. A caller cannot accept an in-bloom offer; the error names `offerId` and `startDay`.

## Verdict

**Functional.** The published window tracks the crop's own GDD bloom window and distinguishes a calendar nectar-season guess; the accept path refuses a window that has already started.

## Findings

- **F-03 (Medium)** — the settlement risk string is disclosure-only (see stage 04/10); the window itself does not influence settlement price except through recorded bloom overlap.
