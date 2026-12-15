# Cherries (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [peaches.md](./peaches.md), [plums.md](./plums.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Sour (tart) cherries are the reliable Iowa cherry: they are grown in orchards and yards across the state, sold fresh or U-pick, and frozen or processed for pies and juice. Sweet cherries are marginal here and are planted only in favored, well-drained sites, because winter injury, spring frost and rain cracking take a heavy toll. Bird damage is a real loss for both types. Iowa cherries are a small-acreage, hand-harvested enterprise, and the document says so rather than implying a large processing sector.

What the benchmark cannot test today: a five-year juvenile wait on a block, a tart/sweet split with different hardiness and pollination, bird loss that arrives without warning, and a processing outlet separate from fresh sale.

## Fit with the current system

- Reuses: `PERENNIAL_PROFILES.cherry` in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (1000 chill hours, dormant window days 355-65, thinning 105-165, bearing age 5, 10,000 lb/acre and 90 cents/lb as provisional bands), plus `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView` and `perennialBlockAlerts`.
- Reuses: `FROST_CROP_HARDINESS_C.cherry` (-2 C, provisional), `FROST_HARDINESS_PROVISIONAL_CROP_IDS`, `blockWinterInjuryPctForCold`, `winterInjuryStampedField` and `frostHarvestGateForField` in `src/farmbench/engine/water-operations.ts`.
- Reuses: the `orchard_replant` host group in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `orchardReplantSuccessorPressure`, `recordBlockDiseasePressure`, `sellPerennialFruitLot` and `disposePerennialFruitLot`.
- Reuses: direct-sale helpers in `src/farmbench/engine/direct-channels.ts` and the `direct_local`, `direct_csa` and `food_hub` market rows for fresh fruit.
- Reuses: the cooler pattern from the flower enterprise (`FLOWER_COOLER_BUILD_SPEC`, `COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE` in `src/farmbench/engine/infrastructure-assets.ts`).
- Genuinely new: a tart/sweet cultivar split with different hardiness and a sweet-cherry pollination requirement, a bird-loss pressure, and a tart-cherry processing outlet alongside fresh sale.
- Closest existing analogue: the peach block. It is not a relabel because cherry bears later (year 5), is far more exposed to birds, and splits into a processing crop and a fresh crop.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam in full sun with good air drainage; pH near neutral (provisional). The profile uses 1000 chill hours. Sweet cherries need milder sites than tart; tart cherries are the realistic Iowa default.
- Calendar: dormant planting, first bearing in year 5 under the profile, spring bloom with frost risk, early-summer harvest, dormant pruning and post-bloom thinning. Birds arrive as the fruit colors.
- Nutrients and water: moderate nitrogen (excess pushes soft growth and canker), adequate potassium, irrigation in dry spells during fruit fill, and no wet feet.
- Rotation, pests and disease: `orchard_replant` host group, brown rot, cherry leaf spot, bacterial canker, cherry fruit fly and birds. Sweet cherries need a compatible pollenizer; tart cherries are largely self-fruitful.
- Harvest form: hand-picked with stems for fresh sale, or shaken/stripped for processing in larger orchards; Iowa scale is overwhelmingly hand harvest. Tart cherries are pitted before freezing or processing.

## Implementation proposal

1. Data-only stage: add a `cherry_sweet` profile (or a `cultivarGroup` on the existing `cherry` block) with its own hardiness, pollination and market rows; keep `cherry` as the tart default so existing saves are unchanged. Add processing and fresh market rows with `lb` units and appropriate grade acceptance. No new engine subsystem.
2. Mechanics stage: a bird-loss pressure applied between color and harvest; a sweet-cherry pollination factor; a processing-grade split that routes tart lots to a processor rather than the instant-sale fruit outlet. Reuse `recordBlockYield` and the existing harvest guard.
3. Calibration stage: yield, price, bird-loss and winter-kill bands against Iowa and regional references, plus a processing-contract price band.

Existing runs stay byte-identical because no opening farm has a cherry block and the tart profile values are unchanged.

## Equipment and facilities

- Existing: flower cooler as the template for a small fruit cold room; pruning tools, ladders and bins from the orchard family.
- Planned sibling: [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md) covers ladders, picking buckets, netting, bins and cooler rows.
- Buildings: cold room, pitting and freezing space for tart cherries, and a U-pick scale.
- Bird netting or other bird protection is a real capital item; its cost is an `estimate`.

## Markets and buyers

- Tart-cherry processors and freezers, plus pie-filling and juice buyers.
- U-pick, farm stand, farmers markets and `direct_local`/`direct_csa`.
- `food_hub` and local grocery/restaurant buyers for fresh sweet cherries.
- Winery or value-added buyers are possible but not assumed.
- Perishability: fresh cherries are short-lived and need cooling; tart cherries can be frozen, which extends the marketing window but requires freezer capacity.

## Economics

The existing profile is provisional: 2,000,000 cents/acre to establish, 26,000 cents/acre to prune and 28,000 cents/acre to thin each year, 10,000 lb/acre at bearing and 90 cents/lb. That is 900,000 cents/acre of gross fruit value in a full bearing year, against a five-year wait, so `get_perennial_status` correctly reports payback beyond the 365-day horizon. Sweet-cherry prices may be higher but yields and survival lower; processing prices are lower than fresh. All of those splits are `estimate` until sourced. A calibration pass must match an ISU Extension or regional cherry budget and show that bird loss and winter kill prevent a risk-free crop.

## Data requests (external sources needed)

- ISU Extension fruit/orchard budget and Iowa cherry variety observations for tart and sweet types.
- USDA NASS cherry production and price series for the Midwest, if Iowa-specific data is not published.
- Tart-cherry processor contract terms, grades and pitting/freezing costs.
- Bird-damage observations and netting costs.
- Sweet-cherry winter survival and pollenizer requirements for Iowa sites.
- Cooler and freezer capacity costs.

Each missing number blocks a calibration claim; without them the cherry profile stays a provisional band.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Yield and harvest]]`
- `[[marketing-channels#Direct channels]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[catalog#Catalog bundle]]`

When implemented, update the orchard section with tart/sweet cherry notes and the processing outlet. Do not add it to lat.md before implementation.

## Risks and open questions

- Sweet cherries may be too marginal for a fair Iowa benchmark; tart is the honest default.
- Birds can take most of a crop, and the loss must be bounded and observable.
- A single processor can dominate the tart market.
- Five years of cost before any revenue is a long, illiquid bet.

1. Is the tart/sweet split a second profile id or a cultivar group?
2. Should bird loss be weather- and habitat-driven, or a simple seasonal pressure?
3. Does tart processing reuse the flower cooler or need a freezer asset?

## Acceptance ideas

- Adding the sweet-cherry profile and market rows leaves existing runs byte-identical.
- A cherry block cannot harvest before year 5, and the horizon warning is shown.
- Bird pressure reduces the lot but cannot make it negative, and the loss is reported.
- A tart lot routed to processing cannot also settle as fresh instant-sale fruit.
- A hard winter stamps injury and paid pruning recovers bearing without minting cash.
