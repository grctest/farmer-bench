# Pears (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [peaches.md](./peaches.md), [plums.md](./plums.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Pears are a familiar Iowa orchard and farmstead tree, both European types and Asian pears, and are sold fresh at farm stands, U-pick orchards and farmers markets. Fire blight is the limiting Iowa problem: an outbreak can blacken and kill limbs, and sometimes whole young trees, in a single warm, wet spring. Fresh-market pears also have a ripening and storage story that apples share only partly, since most European pears are picked mature but unripe and finish ripening off the tree. The enterprise is small-scale and worth including because it tests a disease-driven perennial loss and a post-harvest handling decision the current block system does not represent.

What the benchmark cannot test today: a fire-blight outbreak that removes a block's capital, a harvest timed to storage rather than to eating ripeness, and a cool-storage holding period before sale.

## Fit with the current system

- Reuses: the perennial block subsystem in `src/farmbench/engine/perennial-blocks.ts`: `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `blockStructureId` and the NAV-bearing structure in `establishBlock`.
- Reuses: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` and `FROST_HARDINESS_PROVISIONAL_CROP_IDS` for bloom frost, plus `frostHarvestGateForField` in `src/farmbench/engine/water-operations.ts`.
- Reuses: `recordBlockDiseasePressure`, `blockStandHealth01` and `orchardReplantSuccessorPressure` for fire blight and replant pressure; the `orchard_replant` host group lives in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`.
- Reuses: `sellPerennialFruitLot` and `disposePerennialFruitLot`, with `FRUIT_INSTANT_SALE_BASIS` as the current outlet; direct-sale helpers in `src/farmbench/engine/direct-channels.ts` and the `direct_local`, `direct_csa` and `food_hub` market rows.
- Reuses: the cooler pattern (`FLOWER_COOLER_BUILD_SPEC`, `COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE` in `src/farmbench/engine/infrastructure-assets.ts`).
- Genuinely new: a `pear` entry in `PERENNIAL_PROFILES`, a pear hardiness entry, a fire-blight infection pressure driven by warm wet weather, and a ripening/cool-storage step before sale.
- Closest existing analogue: the apple block. It is not a relabel because pears need a fire-blight disease path and an off-tree ripening/storage window, and Asian vs European pears harvest differently.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam in full sun, pH near neutral (provisional), avoiding low frost pockets. Bloom frost is a real risk; fire blight favours warm, wet spring weather.
- Calendar: dormant planting, first bearing around 5 years (estimate), spring bloom, late-summer to autumn harvest, dormant pruning and thinning. European pears are picked firm and ripened later; Asian pears are usually tree-ripened.
- Nutrients and water: moderate nitrogen, because excess soft growth worsens fire blight, plus adequate potassium and irrigation during fruit sizing.
- Rotation, pests and disease: `orchard_replant` host group; fire blight, pear scab, pear psylla, codling moth and plum curculio. Fire-blight sanitation (cutting out infected wood) is a recurring cost.
- Harvest form: hand-picked into bins; grading, cooling and ripening before sale.

## Implementation proposal

1. Data-only stage: add a `pear` profile to `PERENNIAL_PROFILES` with all bands tagged `estimate` (see Economics); add `pear` to `FROST_CROP_HARDINESS_C` and `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; add `pear: 'orchard_replant'` to `ROTATION_PATHOGEN_HOST_GROUPS`; add fresh-market rows. No mechanics change.
2. Mechanics stage: a fire-blight infection pressure that reads degree days and wetness and writes through `recordBlockDiseasePressure`; a prune-sanitation cost; and a cooler-held ripening/sale path modelled on the flower cooler instead of the instant-sale basis.
3. Calibration stage: yield, price, fire-blight incidence and storage-loss bands against Iowa and regional pear references.

Existing runs stay byte-identical because no opening farm has a pear block and no existing profile is changed.

## Equipment and facilities

- Existing: pruning tools, ladders, bins and the flower cooler pattern; orchard tools from the equipment family.
- Planned sibling: [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md) covers ladders, pruning tools, bins and cooler rows.
- Buildings: cold room for holding and ripening (capacity in bins), plus packing space.
- Sanitation tools for fire-blight pruning are a real recurring input, not a one-time purchase.

## Markets and buyers

- U-pick and farm stand; farmers markets and `direct_local`/`direct_csa`.
- `food_hub`, local grocery and restaurant produce buyers.
- Asian pears often command a premium over European pears.
- Perry or cider makers are a niche outlet, not a main market.
- Perishability: pears can be stored cold for a period, but a missed ripening window produces mealy or rotting fruit.

## Economics

No pear profile exists, so every figure is an `estimate` placeholder, not a calibrated value: establishment 1,800,000 cents/acre, prune 24,000 and thin 30,000 cents/acre per year, bearing age 5, 16,000 lb/acre at bearing and 55 cents/lb, which would give 880,000 cents/acre of gross fruit value in a full bearing year. These numbers are deliberately close to the apple/peach bands because no pear trial data is in hand; they must be replaced, not defended. A calibration pass must match an ISU Extension orchard budget and a documented fire-blight loss frequency, and must show that storage and ripening costs are paid before the fruit can be sold.

## Data requests (external sources needed)

- ISU Extension pear variety trials, fire-blight observations and an orchard enterprise budget.
- USDA NASS pear production and price series for the Midwest, if Iowa-specific data is not published.
- Fire-blight epidemiology thresholds (degree days, wetting) and control costs.
- European vs Asian pear storage life, ripening conditions and market prices.
- Nursery stock costs and pollenizer requirements.
- Cooler and ripening-room capacity costs.

Each missing number blocks a calibration claim; without them the pear profile is a placeholder.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Planting timing and weather losses]]`
- `[[marketing-channels#Direct channels]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[catalog#Catalog bundle]]`

When implemented, add pear to the orchard profile list and document the fire-blight and storage seams. Do not add it to lat.md before implementation.

## Risks and open questions

- Fire blight can kill a block quickly; the model must price the loss without making pears unplayable.
- Storage and ripening add cost and a spoilage risk that a simple instant sale hides.
- Pollination and Asian/European market differences may need separate profiles.
- Iowa pear demand may be thin outside direct sales.

1. Is one `pear` profile enough, or do Asian and European pears need separate rows?
2. Should fire blight be a weather-driven infection model or a seeded outbreak event?
3. Does the storage path belong to the cooler asset or to a new ripening-room structure?

## Acceptance ideas

- Adding the pear profile leaves every existing and golden run byte-identical.
- A pear block cannot harvest before its bearing age and is never harvestable twice in one year.
- A fire-blight pressure stamp drags bearing, appears in alerts, and can be cleared only by the paid removal/replant path.
- Fruit held in the cooler cannot settle above its stored book value or bypass the cooler capacity gate.
- A hard-frost seed at bloom reduces the pear lot without minting cash.
