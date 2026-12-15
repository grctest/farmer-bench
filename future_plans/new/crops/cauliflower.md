# Cauliflower (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [broccoli](./broccoli.md), [cabbage](./cabbage.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Fresh-market cauliflower is grown on Iowa diversified vegetable farms for CSA boxes, farmers markets and restaurants, mostly through transplants in spring and fall windows. It is a smaller crop than broccoli and a harder one: Central Iowa heat can rice the curd or button the plant, and a cold snap after a warm spell can trigger premature heads. It belongs in the register because market farms do grow it commercially at a small scale, and because it exercises a strict harvest-timing and curd-quality model that no existing crop covers.

What the benchmark cannot test today: a transplanted crop whose saleable product is a single curd with a narrow harvest window, a quality state that degrades in the field (riceness, discoloration, bolting) before it is picked, and blanching as a field operation. Cabbage models a head, but not a curd that must be cut at exactly the right moment.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers cauliflower-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`, `#transplantHealthPopulationFactor`) once a `cauliflower` entry exists.
- Reuses protected structures and climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#protectedYieldFactor`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#greenhouseDiseaseFactor`) for early and late tunnel curds.
- Reuses cooling gates (`engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`, `#COOLER_FULL_CODE`) and postharvest lines `hydro_cooler`, `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`).
- Reuses direct channels `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Genuinely new: a curd quality state (tight, ricey, discoloured, bolted), a narrow harvest window with a hard upper bound, and a blanching operation that ties leaves over the curd.
- Closest existing analogue: broccoli for the transplanted brassica head and cooling, and cabbage for the head grade. It is not a relabel: the curd is the whole product, the harvest window is days wide, and quality falls in the field if the cut is late.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH about 6.0-6.8 (`estimate`), raised beds; cool-season and more stress-sensitive than broccoli. Heat gives ricey curds, cold gives buttoning, and direct sun discolours white curds.
- Calendar: transplants raised 4-6 weeks; spring set late April to May, fall set July for September-October harvest; succession every 2-3 weeks because each planting holds its curd for only a short window.
- GDD and varieties: base 5 °C with roughly 1,100-1,400 GDD from transplant to curd (`estimate`). White, orange, purple and Romanesco types as variety traits; self-blanching and tie-up types.
- Spacing and population: 18-24 in in-row on 30-36 in rows (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: heavy N feeder with adequate P/K, boron and molybdenum; steady moisture, and stress at curd initiation is what causes buttons.
- Rotation, pests and disease: rotate 3-4 years away from brassicas. Imported cabbageworm, cabbage looper, diamondback moth, aphids and flea beetle; alternaria, black rot, clubroot and hollow stem.
- Harvest form: hand cut when the curd is tight and before it rices, trimmed with a leaf jacket, hydro-cooled and graded by curd diameter, tightness and colour. Unit `lb` with head packs.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `cauliflower` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/cauliflower.json` with GDD base 5 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `row_crop` flag and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `cauliflower` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: a `cauliflower` entry in `engine/transplants.ts#TRANSPLANT_CROPS`; a curd quality state that ages in the field; a narrow harvest window; a blanching operation; hydro-cooling and head grade bands; harvest aggregated through `engine/harvest-summary.ts#upsertHarvestSummary`.
3. Calibration stage: reference bands for yield, price, hand hours, pack-out and shrink; golden scenarios for a spring crop, a fall crop, a tunnel crop, a late cut that rices and a missed-cooling failure.

Existing runs stay byte-identical when the feature is absent: no opening field plants cauliflower and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Greenhouse for transplants, transplanter, drip tape, knives, harvest crates, hydro cooler, wash/pack table and cold room.
- Existing lines that fit: `hydro_cooler`, `wash_pack`, `grader_sizer`; `high_tunnel` through `PROTECTED_STRUCTURES`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants and food hub.
- Wholesale: grocery and co-op produce buyers and distributors; freezing only if a processing line exists.
- Grading and perishability: curd diameter, tightness, colour and jacket leaves drive price; a ricey or discoloured curd is a cull. Cauliflower is more perishable than cabbage and needs fast cooling.

## Economics

Provisional only (`estimate`): per-acre curd yield, price per pound by channel, transplant and cooling cost, hand-cut hours, pack-out loss and shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that transplant, cut and cooling labour is paid before profit.

## Data requests (external sources needed)

- ISU Extension cauliflower or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage, production and price series where cauliflower is reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Curd maturity, ricey onset and shelf life by temperature.
- Spacing, population and variety trial data for Iowa.
- Blanching practice and its effect on curd grade.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Greenhouse climate and IPM]]`, `[[flowers#Quality, storage, and postharvest]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a cauliflower note under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A narrow window can make a good plan fail on one missed cut; the failure must be legible.
- Curd quality is hard to observe; the agent needs a field read, not hidden truth.
- The sector is small; over-weighting vegetables in a Central-Iowa benchmark would be invalid.

1. Is curd quality a stage of the stand or a lot state after harvest?
2. Is blanching a work order or a variety trait?
3. Should cauliflower and broccoli share one brassica grade model with different bands?
4. How is a ricey curd priced: refusal, discount or cull?

## Acceptance ideas

- A late cut rices the curd and lowers grade rather than paying full head yield.
- A transplant batch with low health reduces establishment through `transplantHealthPopulationFactor`.
- Missed cooling discolours the curd and posts shrink, never free yield.
- Every existing commodity, flower and livestock golden run is byte-identical with no cauliflower profile active.
