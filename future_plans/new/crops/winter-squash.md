# Winter squash (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [melons.md](./melons.md), [cucumbers.md](./cucumbers.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Butternut, acorn and delicata are standard Iowa market-farm crops and the backbone of winter CSA shares, farmers-market tables and grocery sales into the cold months. They keep for months without refrigeration, which makes them attractive to small farms that cannot afford much cold storage. Pumpkin already exists in the catalog as a pollination-dependent Cucurbita; winter squash is a sibling with a different harvest, curing and storage profile.

What the benchmark cannot test today: a curing stage between harvest and storage, a storage life measured in months, and a grade that depends on stem, blemish and maturity rather than a single harvest date. Pumpkin covers the vine stand and pollination but is treated as a single harvest.

## Fit with the current system

- Shared lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers winter-squash-specific agronomy, curing, storage, yields and markets.
- Reuses the annual crop stand (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and the existing pumpkin profile in `catalog/data/crops/pumpkin.json` as the Cucurbita template, including its `pollination_effect` and `pollination_dependent` flag.
- Reuses pollination through `engine/bees.ts#pollinationFactor`; the `CROP_POLLINATION` map needs a `winter_squash` key or a shared Cucurbita helper, because it is keyed by crop id and today only knows `pumpkin`.
- Reuses storage shrink through `engine/crop-quality.ts#advanceStoredCropQuality`, which already regrades stored lots nightly and drops empty ones.
- Reuses direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`) and the canning line (`engine/value-added-processing.ts#PROCESSING_LINES.canning`, whose produce input set already accepts `pumpkin` but not squash).
- Genuinely new: a curing window before storage, a multi-month shelf life, and a winter-squash grade (stem intact, mature rind, blemish, size).
- Closest existing analogue: pumpkin. It is not a relabel because winter squash is cured, stored for months, graded for eating quality, and sold through winter shares rather than as a Halloween fruit.

## Agronomy or husbandry requirements

- Ground and climate: warm, well-drained loam; pH around 6.0-6.8 (`estimate`); full sun, frost-sensitive, direct seeded or transplanted after the last frost; black plastic and drip are common.
- Calendar: plant late May to June, harvest in September before a hard frost, cure for one to two weeks (`estimate`) in a warm, ventilated space, then store cool and dry into winter. Butternut keeps longest; acorn and delicata are shorter-lived.
- Nutrients and water: compost and moderate N, adequate K; steady moisture until maturity, then reduce water to harden the fruit.
- Rotation, pests and disease: cucumber beetle, squash bug, vine borer, powdery mildew and Phytophthora; winter squash and pumpkin share a host group, so rotation and unharvested-carryover logic must treat them together.
- Harvest form: hand cut with a stem, single or few passes, cured, graded and stored; culls and immature fruit are separated before storage.
- Varieties: butternut, acorn and delicata types within one `winter_squash` id, with storage life varying by type.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `winter_squash` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/winter_squash.json` with GDD, planting window, seed rate, harvest window, `yield_ceiling`, `base_price` per lb, `pollination_effect`, the `pollination_dependent` flag and provenance tags. Add a seed population band, a handling row, seed product rows, a `winter_squash` entry in the `CROP_POLLINATION` map, and the crop to the direct channel lists. No engine change.
2. Mechanics stage: a curing stage with its own duration and loss, a stored shelf life measured in months, a winter-squash grade, and a shared Cucurbita rotation group with pumpkin. Reuse `advanceStoredCropQuality` rather than a second shrink model.
3. Calibration stage: yield, price, curing loss, monthly storage shrink and cull share; golden scenarios for an early frost, a wet curing window and a stored lot held into February.

Existing runs stay byte-identical when the feature is absent: no opening field plants winter squash and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Plastic mulch, seeder or transplanter, drip tape, harvest knives and bins, curing space, a cool dry storage room and a market trailer.
- Existing: storage helpers in `engine/storage-logistics.ts` where the units fit, and `grader_sizer` (`engine/postharvest.ts`) if sizing is needed.
- Planned catalog rows and capacities: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: winter CSA shares, farmers markets, farm stand and restaurants.
- Wholesale: food hub, grocery and co-op produce buyers.
- Processing: canning line or a processor contract for puree and frozen squash.
- Grading and perishability: stem intact, mature rind and no blemish drive storage life and price; a cured lot keeps for months, an uncured lot does not. Winter squash is the rare vegetable that stores without a cooler.

## Economics

Provisional only (`estimate`): squash per acre, price per pound and per fruit, seed and plastic cost, hand-harvest hours, curing loss, monthly storage shrink and cull share. No number is calibrated. A calibration pass must show that a stored crop earns more than a fresh-market sale of the same harvest after storage losses are paid.

## Data requests (external sources needed)

- ISU Extension winter squash or vegetable enterprise budget.
- USDA NASS Iowa squash acreage and value where reported.
- USDA AMS terminal-market and farmers-market squash prices.
- Curing loss and storage life by type (butternut, acorn, delicata), plus storage shrink and cull rates.
- Processor terms for puree and frozen squash.

Each missing number blocks a calibration claim: without them the doc stays a proposal with `estimate` anchors.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Hauling and storage]]`, `[[crop-operations#Value-added processing]]`, `[[marketing-channels#Direct channels]]`, `[[enterprise-economics#Apiary quality]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a squash note under storage and pollination. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Storage rot can turn a good harvest into a loss weeks later.
- Pumpkin and winter squash share a host group, which needs a real rotation rule.
- Curing space is a capital constraint that is easy to ignore.

1. Is curing a harvest stage, a storage action or a postharvest line?
2. Should winter squash and pumpkin share one Cucurbita profile family?
3. Do we model storage by type (butternut versus acorn) or one shelf life?
4. Is the canning line alias enough, or does squash need its own processing recipe?

## Acceptance ideas

- An uncured lot stored early shrinks or rots faster than a cured lot.
- A stored lot held into winter loses quantity through the existing shrink writer and never gains it back.
- Pumpkin and winter squash planted back to back suffer the shared rotation penalty, while an unrelated crop does not.
- Every existing golden run is byte-identical with no winter-squash profile active.
