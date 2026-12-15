# Plums (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [peaches.md](./peaches.md), [cherries.md](./cherries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Plums are a common Iowa yard and orchard tree, and the state supports two quite different groups: European plums, which are the hardier and more reliable type for fresh eating, jam and drying, and Japanese plums, which give larger, juicier fruit but bloom earlier and are more winter-tender, so they are confined to sheltered sites and good years. Fresh and U-pick sales dominate, with processing for jam, preserves and prunes as a small secondary outlet. The crop is included because it is a real Iowa orchard fruit with a genuine type-dependent hardiness story, not because Iowa has a commercial plum industry.

What the benchmark cannot test today: a block where the type chosen changes the frost and winter risk, a pollination requirement, and a processing outlet for fruit that cannot be sold fresh.

## Fit with the current system

- Reuses: the perennial block subsystem in `src/farmbench/engine/perennial-blocks.ts`: `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `blockStructureId` and the NAV structure.
- Reuses: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` and `FROST_HARDINESS_PROVISIONAL_CROP_IDS` for bloom frost, plus `frostHarvestGateForField` in `src/farmbench/engine/water-operations.ts`.
- Reuses: `recordBlockDiseasePressure`, `blockStandHealth01`, `orchardReplantSuccessorPressure` and the `orchard_replant` host group in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`.
- Reuses: `sellPerennialFruitLot` and `disposePerennialFruitLot`; direct-sale helpers in `src/farmbench/engine/direct-channels.ts`; the `direct_local`, `direct_csa` and `food_hub` market rows.
- Reuses: the cooler pattern (`FLOWER_COOLER_BUILD_SPEC`, `COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE` in `src/farmbench/engine/infrastructure-assets.ts`).
- Genuinely new: a `plum` entry in `PERENNIAL_PROFILES` with a type modifier (European vs Japanese), a plum hardiness entry, a pollination factor, and a jam/processing outlet for fruit that fails the fresh grade.
- Closest existing analogue: the cherry block. It is not a relabel because plums split into two types with different bloom dates and hardiness, are processed into preserves rather than frozen as a rule, and are vulnerable to black knot.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam in full sun, pH near neutral (provisional), avoiding frost pockets. Japanese plums bloom earlier and are more exposed to spring frost; European plums are the safer Iowa choice. Chill hours are typically met in Iowa (provisional).
- Calendar: dormant planting, first bearing around 4-5 years (estimate), spring bloom, summer harvest, dormant pruning and thinning. Pruning is also the black-knot control.
- Nutrients and water: moderate nitrogen, adequate potassium, irrigation during fruit fill, good drainage.
- Rotation, pests and disease: `orchard_replant` host group; brown rot, black knot, bacterial spot, plum curculio and aphids. Many cultivars need cross-pollination.
- Harvest form: hand-picked, soft fruit; a second processing stream for jam, preserves and drying.

## Implementation proposal

1. Data-only stage: add a `plum` profile to `PERENNIAL_PROFILES` with a type modifier and all bands tagged `estimate`; add `plum` to `FROST_CROP_HARDINESS_C` and `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; add `plum: 'orchard_replant'` to `ROTATION_PATHOGEN_HOST_GROUPS`; add fresh and processing market rows. No mechanics change.
2. Mechanics stage: apply the type modifier to bloom date and hardiness; add a pollination factor; route low-grade fruit to a processing outlet instead of paid disposal; reuse `recordBlockDiseasePressure` for black knot and brown rot.
3. Calibration stage: yield, price, frost-loss and processing-price bands against Iowa and regional references.

Existing runs stay byte-identical because no opening farm has a plum block and no existing profile is changed.

## Equipment and facilities

- Existing: pruning tools, ladders and bins from the orchard family; flower cooler pattern for a small cold room.
- Planned sibling: [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md) covers ladders, pruning tools, bins and cooler rows.
- Buildings: cold room (capacity in bins), a jam/preserve kitchen if processing is modelled, and packing space.
- Black-knot pruning requires sanitising saws between cuts; a small but real consumable cost.

## Markets and buyers

- U-pick and farm stand; farmers markets and `direct_local`/`direct_csa`.
- `food_hub` and local grocery or restaurant buyers.
- Jam, preserve and prune processors for European plums.
- Perishability: soft fruit with a short window; processing extends the window but needs kitchen capacity and food-safety rules.

## Economics

No plum profile exists, so every figure is an `estimate` placeholder, not a calibrated value: establishment 1,500,000 cents/acre, prune 22,000 and thin 28,000 cents/acre per year, bearing age 4, 12,000 lb/acre at bearing and 50 cents/lb, which would give 600,000 cents/acre of gross fruit value in a full bearing year. Japanese plums may price higher but yield less often. A calibration pass must match an ISU Extension orchard budget and must show that frost and black-knot losses prevent a risk-free crop.

## Data requests (external sources needed)

- ISU Extension plum variety observations, hardiness data and an orchard enterprise budget.
- USDA NASS plum and prune production and price series for the Midwest, if Iowa-specific data is not published.
- Pollination requirements by cultivar.
- Processing costs and prices for jam, preserves and prunes, including food-safety licensing.
- Frost probabilities by bloom date and winter-kill observations.
- Cooler capacity and packaging costs.

Each missing number blocks a calibration claim; without them the plum profile is a placeholder.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Planting timing and weather losses]]`
- `[[marketing-channels#Direct channels]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[catalog#Catalog bundle]]`

When implemented, add plum to the orchard profile list and document the type modifier and processing outlet. Do not add it to lat.md before implementation.

## Risks and open questions

- Japanese plums may be too marginal in most Iowa winters; European types are the honest default.
- Black knot is persistent and can force removal of wood or the block.
- A processing kitchen adds regulatory and labour complexity.
- The fresh market for plums may be thin outside direct sales.

1. Should European and Japanese plums be one profile with a type modifier or two profile ids?
2. Is jam processing a new processing chain or a variant of an existing sale path?
3. Should pollination be a yield factor or an establishment-time cultivar requirement?

## Acceptance ideas

- Adding the plum profile leaves every existing and golden run byte-identical.
- A Japanese-type block suffers more frost damage than a European block under the same weather seed.
- A plum block cannot harvest before its bearing age and is never harvestable twice in one year.
- Low-grade fruit can be processed but never minted as fresh No. 1 value.
- A black-knot pressure stamp drags bearing and appears in alerts.
