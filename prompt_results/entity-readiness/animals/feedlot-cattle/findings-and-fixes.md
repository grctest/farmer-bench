# Findings and fixes - feedlot

## F-F1 - Advertised `beef_feedlot` alias is missing (Low)

- Evidence: no `beef_feedlot` row or alias in `src/farmbench/catalog/data/animals/animals.json` or `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` maps `feeder`, `feeder_cattle` and `feedlot_cattle` to `feedlot` but not `beef_feedlot` (source-verified).
- Impact: a caller using the calibrated species name `beef_feedlot` fails to resolve.
- Fix: add `beef_feedlot: 'feedlot'` to `SPECIES_ID_ALIASES` in `src/farmbench/engine/calibrated-livestock.ts`.
- Regression: positive - `normalizeCalibratedSpeciesId('beef_feedlot')` returns `feedlot`; negative - an unknown alias still passes through unchanged.

## F-F2 - No pre-purchase facility/THI/pen-condition brief (Medium, open)

- Evidence: facility capacity is enforced at purchase (`buyLivestock`), but the briefing does not summarise facility fit, heat band or pen condition before the commit (source-verified gap on the purchase path read).
- Fix: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` - return a `placementBrief` with facility capacity headroom, THI band and `penConditionGainFactor` in the result data.
- Regression: positive - an over-warm, full pen shows a warning before cash moves; negative - a healthy placement shows no warning.

## F-F3 - Phase bands are age-based, so a 180-day finish may read `grower` (Medium)

- Evidence: `cattlePhaseForAgeDays` uses animal age, not days-on-feed (source-verified). A finish starting at age 180 ends at age 360, still `grower`.
- Impact: the phase label (and the 0.8/0.6 penalty for feeding a different phase) can misalign with the actual finish stage.
- Fix: `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays` - add a days-on-feed argument and prefer it for feedlot herds.
- Regression: positive - a day-180 feeder fed starter after day 90 takes the 0.8 penalty; negative - a correctly phased pen is undocked.

## F-F4 - Carcass-outlet weight basis disagreement (Medium, open)

- Evidence: processing grades read `avgWeightKg`, while live-sale quotes use live weight with shrink; the two bases are not reconciled (prompt note + source shape). Not re-probed.
- Fix: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` - publish the live-to-carcass basis and use one basis at every outlet.
- Regression: positive - the same animal quotes consistently at processor and auction; negative - a caller weight cannot shift either quote.

## F-F5 - Grass-only grade cap is live and is not a defect

- Evidence: `beefCarcassGrade` applies the grass-only cap (source-verified). Do not re-report.

## F-F6 - Phase gain penalty dormant premise is refuted

- Evidence: `cattlePhaseGainFactor` is consumed from `livestock-husbandry.ts` (source-verified). Do not re-report.
