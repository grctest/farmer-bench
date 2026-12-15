# Sweet sorghum (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [corn-silage.md](./corn-silage.md), [maple-syrup.md](../../new/crops/maple-syrup.md), [maple-equipment.md](../../new/equipment/maple-equipment.md).

## Why Iowa

Sweet sorghum is grown in Iowa for sorghum syrup, a traditional sweetener made
on small farms and at community events, mostly in southern and eastern Iowa
where the season is longer. The crop is also a drought-tolerant forage. Syrup
is sold at farm stores, fairs, groceries and farmers markets, with a few
operations selling in bulk to bakers and distributors. It is small but genuine
Iowa farming: cut stalks, press the same day and boil the juice.

What the benchmark cannot test today: a cane harvest that is neither grain nor
hay, a juice-evaporation step with a real fuel cost, and a retail-versus-bulk
syrup market. The existing `sorghum` profile is a grain crop, and the maple plan
covers evaporation, not a cane crop.

## Fit with the current system

- Reuses `catalog/data/crops/sorghum.json` (GDD base 10, May-Jul planting)
  through `engine/phenology.ts#createCropStand`, `engine/yield.ts#yieldPotential`
  and harvest.
- Reuses `engine/value-added-processing.ts#PROCESSING_LINES`,
  `#buildProcessingLine`, `#processValueAddedBatch` and
  `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` for pressing, boiling and bottling.
- Reuses the maple evaporation pattern in
  [maple-syrup.md](../../new/crops/maple-syrup.md) and
  [maple-equipment.md](../../new/equipment/maple-equipment.md) for fuel and finishing.
- Reuses `engine/direct-channels.ts#directSalePriceCents` for retail,
  `engine/markets.ts` for bulk and `engine/crop-quality.ts#specialtyCropEconomicsBand`.
- Genuinely new: a `sweet_sorghum` profile, cane/syrup products, a mill/press
  row, a fuel-burning line and a no-double-pay guard.
- Closest analogue: grain sorghum plus a maple boil. Not a relabel: the harvest
  is the stalk, sugar is pressed out rather than tapped, and the boil is larger.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: a warm-season grass that tolerates poorer, drier ground
  than corn; best in southern Iowa. Frost ends the season.
- Calendar: plant late May-June; harvest at soft dough when sugar peaks, late
  August-October and before frost; press within a day because sugar degrades.
- Nutrients and water: lower nitrogen demand than corn (`estimate` 60-100 lb
  N/ac); bagasse returns some nutrients if spread back.
- Rotation, pests and disease: shares sorghum's small-grain host group in
  `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`; watch lodging, stalk
  rots, aphids and borers.
- Harvest form: strip leaves, cut and haul cane, crush, evaporate, skim, filter
  and bottle. Bagasse is feed or bedding.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only: add `sweet_sorghum` to `CROP_IDS`; add
   `catalog/data/crops/sweet_sorghum.json` derived from `sorghum.json` with a
   later harvest window and a cane-tonnage basis; add seed, cane, bulk and retail
   syrup product rows, a chain and mill/evaporator equipment rows. No engine change.
2. Mechanics: add `sorghum_syrup` to `PROCESSING_LINES` with cane input, gallons
   per ton, fuel per gallon, labour, shelf life and a grade; add `press_cane`;
   price bagasse as feed; route retail direct and bulk to the market; guard
   against combining and crushing one stand.
3. Calibration: cane tonnage, syrup recovery, fuel, retail and bulk prices
   against Iowa producer references.

Existing runs stay byte-identical: no opening farm plants sweet sorghum and the grain profile is untouched.

## Equipment and facilities

- Existing: row-crop tractor, wagon, grain truck, mower, bins and scales.
- New: a sorghum mill or cane press, juice settling tanks, an evaporator pan
  and firebox, a skimmer, a filter press, a hydrometer, a bottler and jars.
- Facilities: a ventilated syrup shed with fuel storage, cane storage and bottling space.

## Markets and buyers

- Farm stores, fairs and farmers markets for retail syrup.
- Food co-ops, specialty groceries and bakeries for bottled and bulk syrup.
- Bulk packers, distributors and livestock owners for syrup, bagasse and fodder.

The season is sharp: made in the fall, sold through the year. Retail earns more
per gallon but costs bottles and labour; bulk is simple but buyer-concentrated.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Cane yield | no anchor | `estimate` | Tons per acre |
| Syrup recovery | no anchor | `estimate` | Gallons per ton cane |
| Fuel per gallon | no anchor | `estimate` | Dominant cost |
| Retail and bulk price | no anchor | `estimate` | Per pint, quart or gallon |

Calibration must prove syrup beats grain sorghum on the same field and that
retail bottling earns its premium over bulk.

## Data requests (external sources needed)

- USDA NASS sweet sorghum syrup production and value for Iowa, if reported.
- ISU Extension or Iowa producer guidance for sorghum syrup making.
- Yield, sugar content, fuel use, syrup recovery and prices from Iowa producers.
- Mill, evaporator and bottling equipment prices, and syrup labelling rules.

Each missing number blocks a calibration claim and keeps the enterprise `estimate`/low.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Yield and harvest]]
- [[crop-operations#Value-added processing]]
- [[marketing-channels#Direct channels]]
- [[catalog#Catalog bundle]]

When implemented, note sweet sorghum in [[crops#Yield and harvest]] and add a
syrup line to [[crop-operations#Value-added processing]]. Do not edit lat.md yet.

## Risks and open questions

- Syrup making is hot, slow work and easy to underprice; a delayed press loses sugar.
- The market is thin and seasonal; bulk buyers can set the price.
- Double-pay: one stand must not be both combined and crushed.

1. Is sweet sorghum a new crop id or a harvest-mode flag on `sorghum`?
2. Is evaporation a processing line, a fuelled work order, or the maple pattern?
3. Do we model syrup grades, or one syrup product with a quality band?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- A stand crushed for syrup cannot also be combined for grain that year.
- Fuel is charged per gallon boiled, so evaporation is never free.
- A 200-seed sweep shows no negative syrup quantity and no excess spoilage.
