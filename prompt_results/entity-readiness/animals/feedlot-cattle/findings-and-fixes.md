# Findings and fixes - feedlot cattle

No runtime probe was run; all findings are source-verified.

| ID | Severity | One line |
|---|---|---|
| FF-F01 | Medium | Age-based phase bands mean a placed feeder never reaches `finisher` in a 180-day finish |
| FF-F02 | Medium | No pre-purchase facility/THI/pen-condition brief |
| FF-F03 | Medium | No mud/cold-pen livestock penalty authority |
| FF-F04 | Medium | `beef_feedlot` alias rejected by the acquisition normaliser |
| FF-F05 | Low | Stale `createLivestockSystem` citation |
| FF-F06 | Low | Herd-level age/head abstractions with no feedlot invariant |

## FF-F01 - Phase bands

- Where: `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays`; placement age from `registry-livestock-sales.ts#buyLivestock` (`WEAN_MIN_AGE_DAYS.feedlot = 180`).
- Fix: use days-on-feed bands (or shift the absolute-age bands) as one authority consumed by `evaluateRation` and `cattlePhaseGainFactor`.
- Positive regression: starter -> grower -> finisher over 180 days on feed.
- Negative regression: a cow-calf animal is unchanged.
- Re-verified: `cattlePhaseForAgeDays` is 90/365 (`livestock-ration.ts:145-152`); placement age is `max(180, ageFromWeightDays('feedlot', 380))` (`registry-livestock-sales.ts:1827-1833`) and 380 kg on the published curve is ~43 days (`livestock-growth.ts:63-74,153-177,208-227`), so placement is 180 and a 180-day finish ends at age 360 - still `grower`. The phase penalty is consumed nightly at `livestock-husbandry.ts:344-364`. (source-verified)
- Improved fix: scope the days-on-feed bands to `feedlot` only. `cattlePhaseForAgeDays` is also consumed for `dairy_cow` and `beef_cow_calf` (`livestock-husbandry.ts:347-350`, `registry-livestock.ts:814`), so the original negative regression ("phase function only used for feedlot/broiler") is wrong; changing the shared bands would move dairy and cow-calf phase penalties too. Also note the age/weight disagreement: at age 180 `weightAtAgeKg('feedlot', 180)` is exactly the 650 kg market weight (`livestock-growth.ts:153-177`) while purchase persists `avgWeightKg = 380` (`registry-livestock-sales.ts:1834-1835,2089-2091`). Regression scenarios: (positive) a feeder placed at day 1 sees starter, grower, finisher across 180 days on feed; (negative) dairy and cow-calf phase reads are bit-identical to today; (guard) a feeder held past 365 days on feed still reads `finisher`.

## FF-F02 - Pre-purchase brief

- Where: observation/housing guide paths (no brief found).
- Fix: dry-run readout of facility headroom, THI band and pen condition for a proposed placement.
- Positive regression: 900 head vs 600-head barn warns before purchase.
- Negative regression: 100 head shows headroom.
- Re-verified: facility capacity is enforced only at purchase (`registry-livestock-sales.ts:1920-1935`, `HOUSING_CAP_EXCEEDED`); THI exists as weather state (`livestock-tick.ts:236-289`) but no readout projects it against a requested pen before cash moves. (source-verified absence)

## FF-F03 (Medium, corrected) - Mud/cold pen

- Where: `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd` / `livestock-tick-helpers.ts` (no mud input).
- Fix: add a persisted pen-condition factor to maintenance need or gain.
- Positive regression: wet 0C pen gains less than dry 0C pen.
- Negative regression: dry moderate pen unchanged.
- Corrected: the cold side is already modelled - thermal bands (`livestock-ration.ts:1110-1150`), wind-chill penalty (`livestock-tick.ts:241-252`), and shelter relief (`livestock-ration.ts:1065-1094`, `livestock-tick.ts:253-260`). The real gap is a persisted mud/wet-pen condition input; `COLD_WEAR_MULTIPLIER` is machinery-only (`machinery.ts`). (source-verified)
- Improved fix: feed a persisted `penCondition`/mud share into the existing cold load (or maintenance need) rather than adding a second cold authority; regression scenarios: (positive) wet 0C pen loses more condition than dry 0C pen at equal feed; (negative) dry moderate pen and the existing wind-chill/shelter numbers are unchanged; (guard) a pen-condition value cannot be set by a tool caller.

## FF-F04 - Alias

- Where: `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (missing `beef_feedlot`).
- Fix: add `beef_feedlot: 'feedlot'`.
- Positive regression: `canonicalSpeciesId('beef_feedlot') === 'feedlot'`.
- Negative regression: unknown alias still `UNKNOWN_SPECIES`.
- Re-verified: `canonicalSpeciesId` delegates to `normalizeLivestockSpeciesId` (`registry-livestock-sales.ts:1544-1546`, `calibrated-livestock.ts:131-134`); `SPECIES_ID_ALIASES` has `feeder`/`feeder_cattle`/`feedlot_cattle` but not `beef_feedlot` (`calibrated-livestock.ts:95-115`), while `ENGINE_SPECIES_TO_CALIBRATED` maps `feedlot: 'beef_feedlot'` (`:124`); the catalog has only `feedlot` (`animals.json:60`). `buyLivestock` normalises then rejects at the catalog lookup (`registry-livestock-sales.ts:1685-1692`). (source-verified)

## FF-F05 (Low, corrected) - Stale citation

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.
- Corrected: `createLivestockSystem` does exist - as the herd tick system (`src/farmbench/engine/livestock.ts:368`, `systems.ts:194`); the citation is stale because acquisition is `buyLivestock` (`registry-livestock-sales.ts:1677`), not because the symbol is missing. (source-verified)

## FF-F06 - Herd abstractions

- Where: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` reads herd `daysSinceBirth`.
- Fix: cohort-level ages if individual detail is enabled; add an invariant that sum(cohort head) equals herd head.
- Positive regression: a mixed-age pen reports per-cohort ages.
- Negative regression: single-cohort pen unchanged.
- Re-verified: the feedlot branch derives days on feed and readiness from the single `herd.daysSinceBirth` and `herd.avgWeightKg` (`livestock-cohorts.ts:1529-1551`); no feedlot-specific head/age invariant was found. (source-verified)

## New findings (enhancement pass)

None added. The phase/age and weight clocks disagree (noted under FF-F01), but that is the same root cause as FF-F01 rather than a separate defect.

## Enhancement pass summary

- FF-F01: Confirmed (Medium) - improved fix and corrected regression scope.
- FF-F02: Confirmed (Medium).
- FF-F03: Corrected (Medium) - cold is modelled; the gap is mud/wet pen condition.
- FF-F04: Confirmed (Medium).
- FF-F05: Corrected (Low) - the symbol exists as the tick system.
- FF-F06: Confirmed (Low).
- New: 0.
- Runtime: not re-probed (no probe authorized).
