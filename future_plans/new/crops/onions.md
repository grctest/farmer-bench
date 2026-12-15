# Onions (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [garlic](./garlic.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Bulb onions are grown on Iowa market farms for fresh sales, CSA shares and winter storage shares, and Iowa's muck and sandy vegetable ground supports commercial onion production as well. Growers plant sets or transplants in spring, harvest in mid-to-late summer, cure, and sell fresh, stored, or as culls to restaurants and processors. Onions are also a garden crop, but the register includes them because market farms and storage shares grow them commercially.

What the benchmark cannot test today: a photoperiod-driven bulb crop, curing before storage, a long low-humidity storage season, and a cull market for off-size or thick-necked bulbs. The vegetable umbrella covers lots and buyers; onions add daylength as a crop gate and a curing step.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers onion-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and planting windows in `engine/timing-curves.ts`.
- Reuses daylength and photoperiod gating: `engine/chill-photoperiod.ts#dayLengthHours` and `engine/phenology.ts#photoperiodFactor`. Today winter wheat is the only light-sensitive (long-day) crop, so onion is a second real user rather than a relabel.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`), storage shrink (`engine/crop-quality.ts#advanceStoredCropQuality`) and weight-unit storage (`engine/storage-logistics.ts#isRootWeightUnit`, `#rootStoreBuildQuoteCents`).
- Reuses postharvest `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct buyers `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`).
- Reuses the canning line's produce-input gate (`engine/value-added-processing.ts#PROCESSING_LINES.canning`), which already lists `onion`.
- Genuinely new: a bulb-initiation gate keyed to daylength and variety type, a curing step, onion grade bands (size, neck, doubles), a low-humidity storage class and a cull channel.
- Closest existing analogue: garlic for an allium bulb with curing and storage. It is not a relabel: onions are spring-planted from sets or transplants, bulb under long days, and store cool and dry, while garlic is fall-planted, vernalized, harvested with a scape, and stores warmer.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam or muck, pH about 6.0-6.8; full sun; shallow roots need steady moisture but bulbs need dry weather at harvest.
- Calendar: sets or transplants in April, bulb swelling in June-July, tops falling in late July-August, lift and cure, storage into spring. Green onions are an early fresh sale.
- GDD and varieties: base about 5 °C (`estimate`), but bulbing is driven by daylength: Iowa at roughly 42° N needs long-day varieties that bulb at about 14-16 hours. Storage types such as Copra-type yellows and reds, sweet long-day types, and overwintering sets for scallions.
- Spacing and population: about 4-6 in in-row on 12-18 in rows for bulb onions (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: moderate N early, stop N as bulbs swell; adequate P/K; sulfur affects pungency; drip irrigation with a dry finish.
- Rotation, pests and disease: rotate 3-4 years away from alliums. Onion maggot, thrips, pink root, Botrytis neck rot and downy mildew; weeds dominate at the seedling stage.
- Harvest form: lift when tops lodge, windrow or rack cure 2-4 weeks, top and grade; unit `lb` and 50-lb sack; culls (doubles, splits, thick necks) sold fresh or to processors.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `onion` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/onion.json` with GDD base 5 °C, a long-day photoperiod requirement, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect` and provenance tags. Add a seed population band, a handling row, a seed/set product row, and `onion` to `direct_local`, `direct_csa` and `food_hub`. No engine change.
2. Mechanics stage: an `onion` entry in `TRANSPLANT_CROPS`; a daylength bulb-initiation gate through `photoperiodFactor`; a curing operation before storage; a low-humidity storage class; size and neck grade bands; a cull sale path. Keep commodity harvest byte-identical when the onion profile is absent.
3. Calibration stage: reference bands for yield, price, storage shrink, cull share and hand hours; golden scenarios for a fresh crop, a storage crop and a cull sale.

Existing runs stay byte-identical when the feature is absent: no opening field plants onion and no contract references it.

## Equipment and facilities

- Transplanter or set planter, cultivator, drip tape, undercutter, curing racks or windrow space, topper, sizing line, dry storage and packing tables.
- Existing structures and lines that fit: `wash_pack`, `grader_sizer`, a root-weight store through `engine/storage-logistics.ts`, `PROCESSING_LINES.canning`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA and winter storage shares, restaurants, food hub.
- Wholesale: grocery and co-op buyers, distributors; processing: canning line, salsa and soup makers; cull markets for seconds.
- Grading and perishability: size, firmness and neck condition drive price; storage onions keep for months when cured and dry, but rot quickly if harvested wet or stored humid.

## Economics

Provisional only (`estimate`): bulb yields per acre, price per pound by grade, set/transplant cost, curing and storage shrink, cull share and hand hours. No number is calibrated. A calibration pass must fit an ISU Extension onion budget and show that storage and culling are priced rather than assumed free.

## Data requests (external sources needed)

- ISU Extension onion or vegetable enterprise budget.
- USDA NASS Iowa onion acreage, production and price where reported.
- USDA AMS terminal-market and farmers-market onion prices.
- Variety daylength requirements and storage life by type.
- Curing and storage shrink rates, and cull price references.
- Spacing, population and weed-control trial data.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Crop quality and rotation memory]]`, `[[crops#Greenhouse climate and IPM]]`, `[[crop-operations#Quality grading]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and note onion as a second photoperiod-gated crop beside winter wheat. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Photoperiod gating could break winter wheat's calibration if implemented as a second code path rather than one authority.
- Storage rot can wipe out a winter share; losses must be posted, not hidden.
- Thrips pressure and virus transmission are hard to model without a vector.
- The sector is small; over-weighting it in the benchmark would be invalid.

1. Is one `onion` id enough, or do storage, sweet and green-onion types need separate profiles?
2. Is curing a work order, a postharvest line, or an implicit storage precondition?
3. Should the cull channel be a direct buyer or a processor input?
4. Does daylength gate bulbing, maturity, or both?

## Acceptance ideas

- A short-day variety planted in Iowa fails to bulb or bulbs poorly, while a long-day variety matures, both through the same `photoperiodFactor`.
- Uncured onions stored in humid conditions rot and lose weight; cured onions hold.
- Cull bulbs settle at a lower quote instead of a fresh price.
- Every existing golden run, including winter wheat, is byte-identical with no onion profile active.
