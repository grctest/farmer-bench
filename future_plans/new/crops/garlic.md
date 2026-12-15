# Garlic (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [onions](./onions.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Garlic is a high-value direct-market crop on Iowa market farms and in CSA shares. Growers plant cloves in fall, mulch, harvest scapes in early summer, lift bulbs in July, cure, and sell fresh bulbs, braids, seed garlic and scapes to farmers markets, restaurants and other growers. Hardneck types are cold-hardy and are the common choice in Iowa; softneck types store longer but are less winter-hardy. Garlic is also a garden crop, but the register includes it because market farms grow and sell it commercially, including seed stock.

What the benchmark cannot test today: a fall-planted crop that overwinters, requires vernalization, yields a secondary sale (scapes) before the main harvest, and carries stand state across the year boundary. The vegetable umbrella covers lots and buyers; garlic adds a seed-stock economy and a curing step.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers garlic-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and winter-crop handling.
- Reuses vernalization and chill: `engine/phenology.ts#vernalizationProgress`, `engine/agronomy.ts#chillingHoursSincePlanting`, `engine/chill-photoperiod.ts#dayLengthHours`; winter wheat is the existing overwintering analogue.
- Reuses seed-lot state for saved cloves (`engine/state/foundation-seams.ts#SeedLotState`) and the cross-year replay guard pattern (`engine/crop-zones.ts#assertFlowerCutRolloverReplay`).
- Reuses storage shrink (`engine/crop-quality.ts#advanceStoredCropQuality`) and direct buyers `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`).
- Genuinely new: clove planting from a seed lot, a fall-to-summer stand across the year boundary, a scape harvest before bulb maturity, curing, bulb grade bands (size, wrapper, disease), and a seed-stock retention choice.
- Closest existing analogue: winter wheat for overwintering and vernalization. It is not a relabel: garlic is planted as cloves rather than seed, harvested as a fresh bulb with a scape side product, cured, sold by bulb grade, and partly retained as next season's seed.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam with good organic matter, pH about 6.0-7.0, raised beds common; fall planting before hard freeze, straw mulch through winter.
- Calendar: plant cloves October, mulch, emergence in spring, scape harvest June, bulb harvest July, cure 3-4 weeks, store. A whole crop-year spans two calendar years.
- GDD and varieties: base about 4.4 °C (`estimate`); vernalization from winter cold is required for bulb formation. Hardneck types (rocambole, purple stripe, porcelain) are hardy with strong scapes and shorter storage; softneck types store longer but risk winter injury.
- Spacing and population: about 6 in in-row on 12 in rows, planted at a few inches depth (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: P/K at planting, N in spring; sulfur affects flavour; stop water as bulbs mature.
- Rotation, pests and disease: rotate 3-5 years away from alliums. Allium leafminer, thrips, onion maggot, bulb mites; white rot (very long-lived), Botrytis and rust.
- Harvest form: scapes sold fresh; bulbs lifted, cured, trimmed and graded; unit `lb` and bulb; seed stock is the largest, cleanest bulbs held back.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `garlic` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/garlic.json` with GDD base 4.4 °C, a fall planting window and a next-year harvest window, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect` and provenance tags. Add a seed population band, a handling row, a garlic-clove seed product and market crop lists. No engine change.
2. Mechanics stage: a fall-planted overwintering stand that carries across the year boundary; vernalization gating through `vernalizationProgress`; a scape harvest; curing; bulb grade bands; a seed-stock retention action tied to `SeedLotState`; storage at about 10-15 °C for hardneck (`estimate`). Keep commodity harvest byte-identical when the garlic profile is absent.
3. Calibration stage: reference bands for bulb yield, scape yield, seed-stock cost, storage life and hand hours; golden scenarios for a hardneck crop, a poor vernalization year and a seed-retention plan.

Existing runs stay byte-identical when the feature is absent: no opening field plants garlic and no contract references it.

## Equipment and facilities

- Clove separator, planter, straw mulch, scape snips, digging fork or lifter, curing racks, trimming table, storage crates and a cool dry room.
- Existing structures and lines that fit: `wash_pack`, `grader_sizer`, dry storage; no cooler is required for cured hardneck garlic.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA, restaurants, seed-garlic buyers, braids and value-added products.
- Wholesale: grocery and co-op buyers, food hub; scapes to restaurants.
- Grading and perishability: bulb size, wrapper condition and disease drive price; cured garlic stores for months, while fresh or damaged bulbs do not. Seed stock commands a premium and is also the input for next season.

## Economics

Provisional only (`estimate`): bulb and scape yields, price per pound and per bulb, seed-clove cost, curing and storage loss, hand hours and seed-stock retention value. No number is calibrated. A calibration pass must fit an ISU Extension garlic or vegetable budget and show that seed cost and hand labour are paid.

## Data requests (external sources needed)

- ISU Extension garlic or vegetable enterprise budget.
- USDA NASS or AMS garlic price references for the Midwest.
- Hardneck versus softneck winter survival and storage life in Iowa.
- Curing and storage shrink rates.
- Seed-garlic prices and scape market prices.
- Spacing, mulch and variety trial data.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Yield and harvest]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a garlic note under overwintering crops. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A warm winter can fail vernalization and cost the bulb crop; that must be visible, not silent.
- White rot can end allium production on a field for years.
- Seed-stock retention could create a free-input loop if clove quality and disease are not priced.
- The sector is small; over-weighting it in the benchmark would be invalid.

1. Does garlic get its own stand type or reuse the winter-crop path?
2. Is seed stock a `SeedLotState`, an inventory lot, or both?
3. Is the scape a second harvest pass on the same stand or a separate product?
4. How is the fall-to-summer crop year keyed in history and harvest summaries?

## Acceptance ideas

- A garlic stand planted in fall is harvested the following summer and its history lands in the correct crop year.
- A winter that fails vernalization produces small or no bulbs.
- Retained seed garlic reduces next season's seed purchase but carries disease risk.
- Every existing golden run, including winter wheat, is byte-identical with no garlic profile active.
