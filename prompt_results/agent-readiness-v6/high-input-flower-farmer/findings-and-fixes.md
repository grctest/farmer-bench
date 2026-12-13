# Findings and fixes - high-input premium flower farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All source-verified; none runtime-probed. Counts: High 1, Medium 2, Low 1.

## F94-01 - High: no florist contract programme

- Evidence: `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` registers `sign_specialty_contract`/`file_specialty_document`/`settle_specialty_contract`, but `src/farmbench/catalog/data/markets/markets.json` publishes only direct flower channels (`florist_direct`, `flower_cull`) and `oil_crush`; no flower specialty programme exists. Flower outlets are `channel_type: "direct"`.
- Impact: the persona's premium strategy - standing florist contracts with delivery windows and identity gates - is advertised in the prompt but has no engine object. A flower grower can only sell spot/direct.
- Fix: add a florist specialty programme in `markets.json` plus a flower branch in `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` and capacity/grade gates keyed to `cut_flowers`/`sunflower_flowers` bunch lots.
- Regression scenarios - positive: a signed florist contract accepts florist_a/b bunches, pays the premium, and posts receivables once; negative: a cull bunch or a grain lot is rejected with a specific code.

## F94-02 - Medium: no flower-specific climate or IPM coupling

- Evidence: `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` is generic; `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` now has flower heat rules (`FLOWERING_HEAT_RULES`), but climate mode, humidity drift and beneficial releases carry no flower branch or flower-specific thresholds.
- Impact: the premium flower strategy pays for tuned climate but the grade response is generic; a flower-specific botrytis/vase-life coupling is not modelled.
- Fix: extend `greenhouseDiseaseFactor`/`advanceProtectedNight` with flower-specific humidity and vase-life factors and publish them through `manage_greenhouse` status.
- Regression scenarios - positive: heating a flower house above the mold threshold improves grade; negative: a non-flower crop keeps its current numbers.

## F94-03 - Medium: premium grade ladder is coarse and there is no flower grading line

- Evidence: `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` has four grades; `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` has no flower/bunch line; `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` has bouquet/wreath/dried profiles but they consume kg.
- Impact: "premium grade minting" is a single threshold function with no stem-length/bloom-count tiering and no flower line to upgrade a lot.
- Fix: add a bunch-based flower grading line to `POSTHARVEST_LINES` and a finer flower grade table in `flower-contract.ts`.
- Regression scenarios - positive: a flower line accepts bunch lots and upgrades within capacity; negative: a kg-based line cannot convert a bunch lot.

## F94-04 - Low: prompt's AUD-02 is resolved; document it as such

- Evidence: `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` routes both flower ids, and `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` has `cut_flowers` and `sunflower_flowers` keys consumed by `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.
- Impact: none in source; the dated note is stale.
- Fix: refresh the implementation notes.
- Regression scenarios - positive: a hot bloom day lowers flower grade; negative: a non-flower crop keeps its own band.
