# Tomatoes (crop)

Status: proposed, not implemented.
Priority: P1.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Fresh-market tomatoes are the anchor crop of Iowa's diversified vegetable sector: CSA farms, farmers-market growers, restaurant suppliers and high-tunnel operations around Central Iowa all grow them, and they are one of the most common tunnel crops on Iowa market farms. Field plantings supply midsummer volume, high tunnels push harvest earlier and later, and paste types feed home and commercial canning and salsa. Tomatoes are also an enormous garden crop, but the register includes them because market farms grow them commercially at a real, if small, scale beside corn and soybeans.

What the benchmark cannot test today: a transplanted, staked, repeatedly harvested fruiting vegetable; ripening after harvest; chilling-sensitive storage; and one crop sold fresh, direct and processed in the same season. The flower enterprise models repeat cuts and cold chain, but a tomato lot changes grade as it ripens and is damaged by the intuitive "coldest cooler" choice.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers tomato-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and planting windows in `engine/timing-curves.ts`.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`, `#transplantHealthPopulationFactor`) once a `tomato` entry exists; today only pumpkin, dry bean, potato, sugar beet and the two flower ids are transplantable.
- Reuses protected structures and climate: `engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#buildProtectedStructure`, `#protectedYieldFactor`, `#frostBufferC`, plus `engine/greenhouse-climate.ts#enableGreenhouseClimate` and `#greenhouseDiseaseFactor`.
- Reuses the repeat-cut settlement pattern (`engine/flower-contract.ts#flowerHarvestReady`, `engine/crop-zones.ts#harvestZone`) and the perishable-lot cooling gates (`engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`, `#COOLER_FULL_CODE`).
- Reuses postharvest lines `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct buyers `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Reuses canning and freezing: `tomato` is already in the produce input set of `engine/value-added-processing.ts` (`PROCESSING_LINES.canning`, `.freezing`).
- Genuinely new: a ripening lot state (mature-green, breaker, ripe, overripe), a chilling-injury rule that penalises storage below roughly 10 °C (`estimate`) rather than rewarding the coldest cooler, determinate/indeterminate habit as a variety trait, and staking and pruning operations.
- Closest existing analogue: cut flowers for repeated harvest and perishable lots. It is not a relabel: fruit ripens after harvest (quality can rise then fall), plants need trellising and pruning, the sale unit is a graded weight lot rather than a bunch, and the same crop moves through fresh, direct and processed channels.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH about 6.0-6.8, full sun, raised beds and plastic mulch common; warm-season, frost-killed and chilling-damaged below about 10 °C after fruit set (`estimate`). High tunnel extends both ends of the season.
- Calendar: transplants raised 6-8 weeks in the greenhouse, field set after last frost (late May in Central Iowa), first ripe fruit late July, harvest to frost; tunnel crops start earlier and a fall tunnel crop can run into November. Determinate paste types are planted once for a concentrated harvest; indeterminate slicers are picked for months.
- GDD and varieties: base 10 °C with maturity around 1,100-1,250 GDD (`estimate`). Determinate types (plum/paste and early slicers) suit field and canning; indeterminate heirlooms, beefsteak and cherry types suit tunnels and staked field rows.
- Spacing and population: determinate rows about 3-4 ft apart with 12-18 in in-row; indeterminate staked plants at 18-24 in in-row on 4-5 ft centres (`estimate`). Populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Staking and succession: stakes or Florida weave in the field, string and clips in tunnels, sucker pruning for indeterminate types. One main planting plus a tunnel succession gives continuous supply instead of a single glut.
- Nutrients and water: moderate N, adequate P/K, calcium and steady moisture to limit blossom-end rot; drip and fertigation; excess N drives foliage over fruit.
- Rotation, pests and disease: rotate 3-4 years away from tomato, pepper, potato and eggplant. Outdoors: early blight, Septoria leaf spot, late blight in cool wet weather, hornworm, fruitworm, flea beetle, aphids. In tunnels: Botrytis, whitefly, thrips and spider mites under high humidity, which `greenhouseDiseaseFactor` already prices above the mold threshold.
- Harvest form: repeated hand harvest every 2-4 days at breaker to ripe, graded by size and defect, packed in lugs or flats; unit `lb` with crate/flat packs. Ripening continues in storage, so grade is a dated lot state rather than a single harvest snapshot.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `tomato` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/tomato.json` with GDD base 10 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect` (self-fertile, wind/shake), the `row_crop` flag and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `tomato` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: a `tomato` entry in `engine/transplants.ts#TRANSPLANT_CROPS`; determinate/indeterminate as a variety trait; a ripening lot state with graded passes; staking and pruning work orders; a chilling-sensitive storage class (about 10-13 °C, `estimate`) on the cooler seam; repeated harvest aggregated through `engine/harvest-summary.ts#upsertHarvestSummary`. The canning line already accepts tomato.
3. Calibration stage: reference bands for yield, price, hand hours, pack-out and shrink; golden scenarios for a tunnel crop, a field determinate crop, a missed-cooling failure and a canning batch.

Existing runs stay byte-identical when the feature is absent: no opening field plants tomato and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Greenhouse for transplants, transplanter, plastic mulch layer, drip tape, stakes and trellis string, pruning shears, harvest lugs, wash/pack table, forced-air cooler set warm, and a canning line.
- Existing structures and lines that fit: `high_tunnel` through `PROTECTED_STRUCTURES`, `wash_pack`, `grader_sizer`, `forced_air_cooler` (setpoint must respect chilling injury), `PROCESSING_LINES.canning`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants, food hub and u-pick.
- Wholesale: grocery and co-op produce buyers, distributors; processing: canning/salsa lines and paste-tomato contracts.
- Grading and perishability: size, colour stage and defect drive price; ripe fruit has a short life and is sensitive to chilling and bruising. Direct buyers pay for flavour and appearance, processors pay for solids and volume. U-pick is a marketing model, not a separate buyer class.

## Economics

Provisional only (`estimate`): field and tunnel yields per acre, price per pound by channel, seed and transplant cost, stake/trellis and labour hours, pack-out loss and storage shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension tomato enterprise budget band and show that staking, pruning and hand harvest labour is paid before profit.

## Data requests (external sources needed)

- ISU Extension tomato and high-tunnel enterprise budgets (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage, production and price series where tomatoes are reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- High-tunnel yield premium and season extension measured in Iowa.
- Processor contract terms for paste/canning tomatoes.
- Chilling-injury thresholds, ripening rates and pack-out loss for fresh tomatoes.
- ISU or regional spacing, population and variety trial data.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Greenhouse climate and IPM]]`, `[[flowers#Repeat-cut lifecycle]]`, `[[flowers#Quality, storage, and postharvest]]`, `[[crop-operations#Value-added processing]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a tomato note under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Late blight can destroy a field crop in a wet year; tunnel production must not be risk-free.
- Chilling injury must punish the intuitive "coldest cooler" action visibly, not hide in a price.
- Staking, pruning and repeated picking can dominate the agent's action budget.
- The sector is small; over-weighting tomatoes in a Central-Iowa benchmark would be invalid.

1. Is one `tomato` id with variety traits enough, or do determinate and indeterminate types need separate profiles?
2. Is ripening a post-harvest lot state, a harvest gate, or both?
3. Should high-tunnel acres be a protected structure on a field (as today) or their own field type?
4. Is u-pick a channel or only a direct-sale setting?
5. Should the canning line accept a graded fresh lot or only culls?

## Acceptance ideas

- An indeterminate tunnel stand produces many graded lots over a season, each with its own ripening state and shelf life.
- Storing ripe fruit below its chilling threshold lowers grade and posts shrink, never free yield.
- A transplant batch with low health reduces establishment through `transplantHealthPopulationFactor`.
- A canning batch consumes tomato and settles a finished good through the existing line.
- Every existing commodity, flower and livestock golden run is byte-identical with no tomato profile active.
