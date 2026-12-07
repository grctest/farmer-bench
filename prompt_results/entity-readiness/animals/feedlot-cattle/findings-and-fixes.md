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

## FF-F02 - Pre-purchase brief

- Where: observation/housing guide paths (no brief found).
- Fix: dry-run readout of facility headroom, THI band and pen condition for a proposed placement.
- Positive regression: 900 head vs 600-head barn warns before purchase.
- Negative regression: 100 head shows headroom.

## FF-F03 - Mud/cold pen

- Where: `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd` / `livestock-tick-helpers.ts` (no mud input).
- Fix: add a persisted pen-condition factor to maintenance need or gain.
- Positive regression: wet 0C pen gains less than dry 0C pen.
- Negative regression: dry moderate pen unchanged.

## FF-F04 - Alias

- Where: `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (missing `beef_feedlot`).
- Fix: add `beef_feedlot: 'feedlot'`.
- Positive regression: `canonicalSpeciesId('beef_feedlot') === 'feedlot'`.
- Negative regression: unknown alias still `UNKNOWN_SPECIES`.

## FF-F05 - Stale citation

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.

## FF-F06 - Herd abstractions

- Where: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` reads herd `daysSinceBirth`.
- Fix: cohort-level ages if individual detail is enabled; add an invariant that sum(cohort head) equals herd head.
- Positive regression: a mixed-age pen reports per-cohort ages.
- Negative regression: single-cohort pen unchanged.
