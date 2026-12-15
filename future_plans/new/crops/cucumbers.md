# Cucumbers (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [melons.md](./melons.md), [winter-squash.md](./winter-squash.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Fresh slicers and pickling cucumbers are grown on Iowa market farms, in high tunnels and in gardens, and pickling cucumbers also move into processor contracts in the region. Fresh fruit goes to farmers markets, CSAs and restaurants; pickling fruit goes to small processors, on-farm value-added lines and contract buyers that grade by size. The crop forces a choice between trellis and ground culture, succession planting and a processor grade ladder.

What the benchmark cannot test today: a vine crop harvested every one to three days, a trellis-versus-ground production choice, a pickling size grade, and a processor contract for a non-bushel crop. Pumpkin is the nearest profile, but it is a single-pass fruit harvest.

## Fit with the current system

- Shared lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers cucumber-specific agronomy, windows, yields, pests and buyers.
- Reuses the annual crop stand (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and the pumpkin profile in `catalog/data/crops/pumpkin.json` as a warm-season vine template.
- Reuses pollination: `engine/bees.ts#CROP_POLLINATION` already carries a `cucumber` entry, and `pollinationFactor` plus `pollination_effect` price the bee effect for field types; parthenocarpic greenhouse types should carry a null or light effect instead.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `raiseTransplants`, `useTransplantBatch`) and protected cultivation (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `protectedYieldFactor`) for high-tunnel and trellised crops.
- Reuses direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`), the wash/pack line in `engine/postharvest.ts#POSTHARVEST_LINES`, and the canning line (`engine/value-added-processing.ts#PROCESSING_LINES`).
- Genuinely new: a pickling size grade ladder, a trellis-versus-ground production mode, a harvest interval of days rather than weeks, and a processor delivery contract for a crop sold by the pound or hamper.
- Closest existing analogue: pumpkin for the vine stand and pollination. It is not a relabel because cucumbers are picked repeatedly, graded by size for pickling, and can be trellised for fresh market.

## Agronomy or husbandry requirements

- Ground and climate: warm, well-drained loam; pH around 6.0-6.8 (`estimate`); frost-sensitive, planted after the last frost; high tunnels extend the season and raise humidity disease pressure.
- Calendar: spring planting late May through June, succession every two to three weeks for fresh market, harvest from July until frost; pickling plantings are timed to the processor's delivery window.
- Nutrients and water: compost and moderate N, steady moisture, drip irrigation; too much nitrogen favors vines over fruit.
- Rotation, pests and disease: cucumber beetle (bacterial wilt), squash vine borer, powdery and downy mildew, aphids; rotate away from other cucurbits; avoid spraying at bloom when bees are working.
- Harvest form: hand pick every one to three days; fresh types on trellis, pickling types on ground; size grades for pickling (small, medium, large) and a marketable fresh grade; rapid cooling.
- Varieties: slicer, pickling and parthenocarpic greenhouse types; the pollinator requirement differs by type.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `cucumber` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/cucumber.json` with GDD, planting window, seed rate, harvest window, `yield_ceiling`, `base_price` per lb, `pollination_effect` and provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row, seed product rows, a `TRANSPLANT_CROPS.cucumber` entry, and `cucumber` to the direct channel crop lists. No engine change.
2. Mechanics stage: repeated short-interval harvest (shared with the umbrella), pickling size grades, a trellis production mode that changes yield and labor, and a processor contract path with delivery windows and grade deductions. Add `cucumber` to the produce input set if the canning line is used for pickles.
3. Calibration stage: yield, price, grade distribution, hand hours and contract terms; golden scenarios for a mildew outbreak, a late succession and a rejected processor load.

Existing runs stay byte-identical when the feature is absent: no opening field plants cucumber and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Trellis and string, plastic mulch, transplanter or seeder, drip tape, harvest hampers, wash/pack line, cooler and a delivery vehicle.
- Existing lines that fit: `wash_pack` and `hydro_cooler` (`engine/postharvest.ts#POSTHARVEST_LINES`); a high tunnel through `engine/protected-cultivation.ts`.
- Planned catalog rows and capacities: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants and food hub.
- Processor: pickling cucumber contracts with size grades, delivery windows and deductions; on-farm canning where a value-added line is built.
- Wholesale: grocery and co-op produce buyers.
- Grading and perishability: pickling grade is size-based and unforgiving; fresh fruit is perishable within days and must be cooled. A processor rejection is a total loss for that load.

## Economics

Provisional only (`estimate`): fresh and pickling yields, price per pound, seed and trellis cost, hand-pick hours, grade-out share and contract price per ton. No number is calibrated. A calibration pass must show that frequent hand picking is paid and that a processor contract cannot be farmed as risk-free volume.

## Data requests (external sources needed)

- ISU Extension cucumber or vegetable enterprise budget.
- USDA NASS Iowa cucumber acreage and value where reported.
- USDA AMS fresh cucumber prices for the Iowa region.
- Pickling processor contract terms (price, size grades, delivery window, deductions).
- Trellis versus ground yield and labor comparisons, and high-tunnel cucumber budgets.

Each missing number blocks a calibration claim: without them the doc stays a proposal with `estimate` anchors.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Greenhouse climate and IPM]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Value-added processing]]`, `[[marketing-channels#Direct channels]]`, `[[marketing-channels#Specialty contracts]]`, `[[enterprise-economics#Apiary quality]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a cucumber note under pollination and processor contracts. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Downy mildew can end a planting quickly; the benchmark must price it.
- Pickling contracts concentrate market risk in one buyer.
- Frequent harvest is labor-heavy and can crowd the action budget.

1. Is trellis a per-field mode or a per-planting choice?
2. Do pickling grades reuse the shared grade ladder or form their own?
3. Is the processor path a specialty contract or a new produce-contract kind?
4. Should high-tunnel cucumbers be a separate profile from field cucumbers?

## Acceptance ideas

- A cucumber stand is picked every few days and each lot carries a pickling size grade.
- A trellised field yields more marketable fruit and costs more labor than a ground field, and the difference is visible.
- A processor load outside the size grades is rejected or deducted, never paid full price.
- Every existing golden run is byte-identical with no cucumber profile active.
