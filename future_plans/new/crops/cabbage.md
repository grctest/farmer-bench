# Cabbage (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Cabbage is grown in Iowa both for fresh market and for processing. Fresh heads move through CSAs, farmers markets and grocery buyers, storage types carry winter shares, and processing cabbage feeds kraut and slaw lines. It is also a common garden crop, but the register includes it because Iowa processors and market farms grow it commercially, and because a head crop with a fermentation outlet exercises a different benchmark path than a picked vegetable.

What the benchmark cannot test today: a single-harvest head crop sold by weight and by head, a near-freezing high-humidity storage regime (opposite of onions), and a fermentation step from raw head to finished sauerkraut. The vegetable umbrella covers lots and buyers; cabbage adds a once-over harvest and a ferment.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers cabbage-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and planting windows in `engine/timing-curves.ts`.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`) once a `cabbage` entry exists.
- Reuses storage shrink and grading (`engine/crop-quality.ts#advanceStoredCropQuality`, `#refinedRotationQualityFactor`) and cooler capacity (`engine/infrastructure-assets.ts#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`).
- Reuses postharvest `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct buyers `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`).
- Reuses the canning line's produce-input gate (`engine/value-added-processing.ts#PROCESSING_LINES.canning`), which already lists `cabbage`.
- Genuinely new: head-maturity gate and head grade bands, a cold-humid storage class (about 0-2 °C, 95% RH, `estimate`), and a kraut fermentation line with salt, time, yield loss and a finished-good grade.
- Closest existing analogue: potato for a single-harvest storage crop with a processing outlet. It is not a relabel: cabbage is transplanted, harvested by firm head rather than lifted tuber, stored cold and humid rather than warm and dry, and fermented rather than fried or canned.

## Agronomy or husbandry requirements

- Ground and climate: fertile, well-drained loam, pH about 6.0-6.8; heavy feeder; frost-tolerant and frost-sweetened in fall; spring and fall crops behave differently.
- Calendar: spring transplants in April for a June-July harvest; fall crop transplanted in July for October-November harvest; storage heads held into winter. Processing deliveries are scheduled to the plant rather than picked at peak.
- GDD and varieties: base about 4.4 °C, 60-100 days to head depending type (`estimate`). Fresh green types, red and savoy types, long-storing storage types, and processing kraut types.
- Spacing and population: about 12-18 in in-row on 30-36 in rows (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: high N with adequate P/K, side-dressed; steady moisture for even head fill; splitting after heavy rain on mature heads.
- Rotation, pests and disease: rotate 3-4 years away from all brassicas. Cabbage looper, imported cabbageworm, diamondback moth, cabbage maggot, aphid and flea beetle; clubroot (very long rotation), black rot and blackleg; weeds dominate early.
- Harvest form: once-over hand cut for fresh, mechanical for processing; unit head and `lb`; storage heads trimmed and cooled; processing heads shredded for kraut.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `cabbage` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/cabbage.json` with GDD base 4.4 °C, spring and fall windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `row_crop` flag and provenance tags. Add a seed population band, a handling row, a seed product row, and `cabbage` to `direct_local`, `direct_csa` and `food_hub`. No engine change.
2. Mechanics stage: a `cabbage` entry in `TRANSPLANT_CROPS`; a head-maturity gate; cold-humid storage class; head grade bands; a kraut fermentation line (shred, salt, ferment, pack) with an engine-derived finished price and yield loss. Keep commodity harvest byte-identical when the cabbage profile is absent.
3. Calibration stage: reference bands for yield, price, storage shrink, fermentation yield, labour hours and pack-out; golden scenarios for a spring crop, a storage crop and a kraut batch.

Existing runs stay byte-identical when the feature is absent: no opening field plants cabbage and no contract references it.

## Equipment and facilities

- Greenhouse for transplants, transplanter, cultivator, harvest knives and crates, wash/pack, cold-humid cooler, shredder, fermentation vessels and a packing area.
- Existing structures and lines that fit: `wash_pack`, `grader_sizer`, `hydro_cooler` (cabbage tolerates near-freezing cold), `PROCESSING_LINES.canning`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA, farmers markets, restaurants and food hub.
- Wholesale: grocery and co-op produce buyers; processing: kraut and slaw makers, canning line.
- Grading and perishability: firmness, head size and colour drive price; storage heads keep for months under proper conditions, while cut or damaged heads rot quickly. Processing pays by tonnage and delivery window.

## Economics

Provisional only (`estimate`): fresh and processing yields per acre, price per pound and per head, transplant cost, storage shrink, fermentation yield and labour. No number is calibrated. A calibration pass must fit an ISU Extension cabbage budget and show that a storage crop and a kraut batch each earn their keep.

## Data requests (external sources needed)

- ISU Extension cabbage or vegetable enterprise budget.
- USDA NASS Iowa cabbage acreage, production and value where reported.
- Processor contract terms for kraut and slaw cabbage.
- Storage temperature, humidity and shrink rates for cabbage.
- Fermentation yield, salt rate and finished-product price.
- Spacing and variety trial data for Iowa.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Value-added processing]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a cabbage storage note. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Clubroot can make a field unusable for brassicas for many years; rotation modelling must not understate it.
- A fermentation line can hide spoilage risk; failed batches must lose money legibly.
- Processing delivery windows can collide with a wet harvest.
- The sector is small; over-weighting it in the benchmark would be invalid.

1. Is one `cabbage` id enough for fresh, storage and kraut types?
2. Is kraut a `PROCESSING_LINES` entry or a postharvest fermentation step?
3. Should storage be a root-store structure, a generic cooler, or a dedicated cold-humid class?
4. Are processor contracts acreage-based or tonnage-based in the model?

## Acceptance ideas

- A storage cabbage lot holds through winter with posted shrink and grade decline, not free yield.
- A kraut batch consumes raw cabbage, charges salt and labour, and settles at an engine price; a failed batch posts a loss.
- A cabbage transplant batch with low health reduces establishment.
- Every existing golden run is byte-identical with no cabbage profile active.
