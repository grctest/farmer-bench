# Eggplant (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [tomatoes](./tomatoes.md), [peppers](./peppers.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Eggplant is a warm-season crop on Iowa diversified vegetable farms: CSA boxes, farmers markets, restaurants and high tunnels around Central Iowa. It needs transplants, plastic mulch and heat, so the Iowa season is short and the high tunnel matters, but it is a standard market-garden crop and it holds a place in cuisine markets for Italian, Asian and specialty types. Eggplant is also a garden crop; the register includes it because market farms grow it commercially at a small scale and because it exercises a heat-loving, repeatedly harvested fruiting vegetable that is more cold-sensitive than tomato or pepper.

What the benchmark cannot test today: a transplanted fruiting vegetable grown on plastic mulch, a harvest that repeats every few days over months, a chilling-sensitive lot with a short shelf life, and a crop whose fruit is harvested immature and does not ripen off the plant. Tomato models a ripening fruit; eggplant does not ripen after harvest.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers eggplant-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`, `#transplantHealthPopulationFactor`) once an `eggplant` entry exists.
- Reuses protected structures and climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#protectedYieldFactor`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#greenhouseDiseaseFactor`) for the main crop on Iowa's short season.
- Reuses the repeat-cut pattern (`engine/flower-contract.ts#flowerHarvestReady`, `engine/crop-zones.ts#harvestZone`), cooling gates (`engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`, `#COOLER_FULL_CODE`) and postharvest lines `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`).
- Reuses direct channels `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Genuinely new: a plastic-mulch planting setting, a chilling-sensitive lot with a short life, a fruit grade based on gloss, size and shape, and a harvest that repeats every few days without a ripening state.
- Closest existing analogue: tomato for the transplanted, repeatedly harvested, chilling-sensitive fruiting vegetable, and peppers for the heat-loving market crop. It is not a relabel: eggplant is set on plastic, is harvested immature, is far more cold-sensitive, and does not ripen after harvest.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH about 6.0-6.8 (`estimate`), raised beds with black plastic mulch; full sun and heat. Cold soil stalls growth, and cool nights cause blossom drop.
- Calendar: transplants raised 7-8 weeks; field set late May to early June after the last frost; first fruit in July; harvest to frost. A high tunnel starts earlier and finishes later.
- GDD and varieties: base 10 °C with roughly 1,400-1,700 GDD to first fruit (`estimate`). Italian globe, Asian slender and specialty striped types as variety traits.
- Spacing and population: 18-24 in in-row on 3-4 ft rows (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: moderate to heavy N, adequate P/K, calcium and steady moisture through drip; plastic mulch warms soil and reduces evaporation.
- Rotation, pests and disease: rotate 3-4 years away from tomato, pepper, potato and eggplant. Colorado potato beetle, flea beetle, aphids, whitefly and spider mites in tunnels; Verticillium wilt and Phomopsis fruit rot.
- Harvest form: hand pick every 3-4 days at full size and glossy colour, cut with a stem, graded by size, shape and gloss, packed in lugs. Unit `lb`; chilling injury below roughly 10-12 °C (`estimate`).

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `eggplant` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/eggplant.json` with GDD base 10 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect` (self-fertile), the `row_crop` flag and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `eggplant` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: an `eggplant` entry in `engine/transplants.ts#TRANSPLANT_CROPS`; plastic mulch as a planting setting; repeated harvest passes; a chilling-sensitive storage class; fruit grade bands; repeated harvest aggregated through `engine/harvest-summary.ts#upsertHarvestSummary`.
3. Calibration stage: reference bands for yield, price, hand hours, pack-out and shrink; golden scenarios for a field crop, a tunnel crop, a cool-night blossom-drop failure and a missed-cooling failure.

Existing runs stay byte-identical when the feature is absent: no opening field plants eggplant and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Greenhouse for transplants, transplanter, plastic mulch layer, drip tape, stakes or trellis for tall types, harvest lugs, wash/pack table and cooler set warm.
- Existing lines that fit: `wash_pack`, `grader_sizer`, `forced_air_cooler` (setpoint must respect chilling injury); `high_tunnel` through `PROTECTED_STRUCTURES`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants and food hub; ethnic grocery and restaurant buyers for specialty types.
- Wholesale: grocery and co-op produce buyers and distributors.
- Grading and perishability: gloss, size, shape and calyx freshness drive price; eggplant bruises easily and is chilling-sensitive, so warm storage and fast sale matter.

## Economics

Provisional only (`estimate`): per-acre yield, price per pound by channel, transplant and mulch cost, hand-pick hours, pack-out loss and shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that picking labour is paid before profit.

## Data requests (external sources needed)

- ISU Extension eggplant or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage and price series where eggplant is reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Chilling-injury thresholds and shelf life for fresh eggplant.
- Plastic mulch and high-tunnel yield effects measured in Iowa.
- Spacing, population and variety trial data.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Greenhouse climate and IPM]]`, `[[flowers#Repeat-cut lifecycle]]`, `[[flowers#Quality, storage, and postharvest]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and an eggplant note under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A cool Iowa June can drop blossoms for weeks; the failure must be visible, not averaged away.
- Repeated picking can dominate the agent's action budget.
- The sector is small; over-weighting vegetables in a Central Iowa benchmark would be invalid.

1. Is one `eggplant` id with variety traits enough for globe and Asian types?
2. Is plastic mulch a field setting, a protected structure or an equipment operation?
3. Is the chilling threshold shared with tomato or separate?
4. Should staking be required for tall types?

## Acceptance ideas

- A tunnel crop produces many graded lots over the season, each with its own shelf life.
- Cool nights drop blossoms and cut set rather than silently reducing yield.
- Storing fruit below its chilling threshold lowers grade and posts shrink, never free yield.
- Every existing commodity, flower and livestock golden run is byte-identical with no eggplant profile active.
