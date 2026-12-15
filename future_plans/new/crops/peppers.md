# Peppers (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [tomatoes](./tomatoes.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Bell and specialty peppers are a mainstay of Iowa market farms, CSAs and farmers markets, and high tunnels extend the coloured-pepper season into fall. Growers around Central Iowa raise bells alongside jalapeño, poblano, Anaheim, banana and habanero types for salsa, roasting and hot-sauce blends, and restaurants and specialty groceries buy locally. Peppers are also a garden crop, but the register includes them because diversified market farms grow them commercially at a real, if small, scale.

What the benchmark cannot test today: a transplanted warm-season crop with distinct green and coloured harvest stages, a roasting value-added step, and a crop that shares a rotation family with tomatoes but has its own storage and chilling behaviour. The vegetable umbrella covers lots and buyers; peppers add a second harvest-stage model and a heat-processed product.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers pepper-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and planting windows in `engine/timing-curves.ts`.
- Reuses transplant batches and protected structures (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`; `engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#protectedYieldFactor`) once a `pepper` entry exists.
- Reuses greenhouse climate and IPM (`engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#greenhouseDiseaseFactor`, `#scoutGreenhouse`) for tunnel disease pressure.
- Reuses postharvest `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct buyers `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`).
- Reuses the canning line's produce-input gate (`engine/value-added-processing.ts#PROCESSING_LINES.canning`), though `pepper` is not yet an accepted alias.
- Genuinely new: green-versus-coloured harvest stages on the same stand, a roasting line (fire-roast, peel, pack; weight loss but a higher finished price), a pepper chilling threshold (about 7-10 °C, `estimate`) and pepper grade bands.
- Closest existing analogue: tomato. It is not a relabel: peppers are picked at two ripeness stages, roasted and peeled rather than canned whole, tolerate slightly cooler storage, are not pruned and trellised the same way, and suffer blossom drop in extreme heat rather than fruit-set failure from excess nitrogen.

## Agronomy or husbandry requirements

- Ground and climate: warm-season, soil above about 15 °C at transplant, plastic mulch and drip common; pH about 6.0-6.8, well-drained loam; frost-sensitive and damaged by cold soil.
- Calendar: transplants raised 8-10 weeks; field set late May; green harvest from late July and coloured fruit through September; tunnel plantings start earlier and finish later.
- GDD and varieties: base 10 °C, roughly 1,000-1,200 GDD to coloured maturity (`estimate`). Bells (e.g. blocky green-to-red types), jalapeño, poblano, Anaheim, habanero, banana and sweet snacking types.
- Spacing and population: about 12-18 in in-row on 30-36 in rows, bells wider than small hot types (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: moderate N, adequate calcium and steady drip moisture to limit blossom-end rot; mulch conserves heat and water; excess N delays fruit set.
- Rotation, pests and disease: rotate 3-4 years away from pepper, tomato, potato and eggplant. Aphids, flea beetle, Colorado potato beetle, hornworm and pepper maggot; bacterial spot, anthracnose and Phytophthora in wet seasons; sunscald on exposed fruit; blossom drop above about 32 °C (`estimate`).
- Harvest form: repeated hand pick; green fruit is early volume, coloured fruit is the premium grade; roasting is a separate pack step; unit `lb` with bushel-crate packs and a roast-pack finished good.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `pepper` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/pepper.json` with GDD base 10 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect` (self-fertile), the `row_crop` flag and provenance tags. Add a seed population band, a handling row, a seed product row, and `pepper` to `direct_local`, `direct_csa` and `food_hub`. No engine change.
2. Mechanics stage: a `pepper` entry in `TRANSPLANT_CROPS`; a two-stage harvest gate (green, then coloured) reusing the repeat-harvest pattern; a roasting line or postharvest step with an engine-derived roasted price and weight loss; a chilling storage class; grade bands. Keep commodity harvest byte-identical when the pepper profile is absent.
3. Calibration stage: reference bands for yield, green-versus-coloured price spread, roasting yield, hand hours and pack-out; golden scenarios for a tunnel crop, a coloured-pepper run and a roasting batch.

Existing runs stay byte-identical when the feature is absent: no opening field plants pepper and no contract references it.

## Equipment and facilities

- Greenhouse for transplants, transplanter, plastic mulch layer, drip tape, harvest crates, a roaster and peel table, wash/pack, and a cooler.
- Existing structures and lines that fit: `high_tunnel`, `wash_pack`, `grader_sizer`, `hydro_cooler` or `forced_air_cooler` only above the chilling threshold.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets (including on-site roasting), CSA shares, restaurants, specialty and ethnic groceries, food hub.
- Wholesale: produce distributors and co-op buyers; processing: salsa and hot-sauce makers, canning line.
- Grading and perishability: size, colour and wall thickness drive price; peppers keep longer than tomatoes but are chilling-sensitive and lose value with soft spots or sunscald.

## Economics

Provisional only (`estimate`): bell and specialty yields per acre, price per pound by stage and channel, transplant cost, roasting yield and price, hand hours and pack-out. No number is calibrated. A calibration pass must fit an ISU Extension pepper budget and show that the green-to-coloured price spread and the roasting margin are both paid for.

## Data requests (external sources needed)

- ISU Extension pepper or vegetable enterprise budget.
- USDA NASS Iowa vegetable series where peppers are reported.
- USDA AMS terminal-market and farmers-market prices for the Iowa region.
- Roasting yield, peel loss and finished-good price.
- Chilling thresholds and storage life for fresh peppers.
- Spacing, variety trial and heat-blossom-drop data.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Greenhouse climate and IPM]]`, `[[flowers#Repeat-cut lifecycle]]`, `[[crop-operations#Value-added processing]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a pepper note beside tomato under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Heat blossom drop and sunscald can turn a good plan into a poor season; they must be legible.
- A roasting line could become free money if peel loss and labour are not charged.
- Peppers share disease with tomatoes, so rotation modelling could be gamed by alternating the two.
- The sector is small; over-weighting it in the benchmark would be invalid.

1. Is a coloured-pepper stage a second harvest pass or a grade on the same pass?
2. Is roasting a `PROCESSING_LINES` entry or a postharvest line?
3. Do hot and sweet types need separate price profiles?
4. Should green and coloured fruit share one stand's shelf life or carry different storage classes?

## Acceptance ideas

- A stand yields green lots first and coloured lots later, and coloured lots settle at a higher quote.
- Roasting consumes weight, charges labour and energy, and settles a finished good at an engine price.
- Storing peppers below their chilling threshold lowers grade and posts shrink.
- Every existing golden run is byte-identical with no pepper profile active.
