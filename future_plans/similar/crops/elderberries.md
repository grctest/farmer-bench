# Elderberries (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [blackberries.md](./blackberries.md), [blueberries.md](./blueberries.md), [raspberries.md](./raspberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

American elderberry (*Sambucus canadensis*) is native to Iowa, growing wild on roadsides and
creek bottoms, and commercial plantings have grown around market farms, wineries and
value-added processors. Iowa State University runs elderberry cultivar and production work,
and Iowa processors make juice, syrup, jelly, concentrate and wine, so it is a native
perennial fruit with a real Iowa research base, not a garden curiosity.

What the benchmark cannot test today: a native wetland-tolerant shrub fruit, destemming and
juice as a processing bottleneck, bird depredation, the ripe-versus-unripe cluster harvest,
or a fresh-frozen and juice market instead of a spot elevator sale. There is no elderberry
profile in `engine/perennial-blocks.ts` and no elderberry processing line.

## Fit with the current system

- Reuses `engine/perennial-blocks.ts`: an `elderberry` row in `PERENNIAL_PROFILES` shaped like
  apple, grape, peach, cherry and strawberry, plus the block functions and `*_perennial_*`
  tools (`establishBlock`, `pruneBlock`, `harvestBlock`, `recordBlockYield`,
  `perennialBlockFactor`, `perennialBlockAlerts`, `sellPerennialFruitLot`,
  `disposePerennialFruitLot`).
- Reuses site water truth: wet-tolerant elderberry reads drainage and waterlogging state from
  `engine/soil.ts` (`isTrafficable`, `soilTrafficabilityReason`) and the tile-drainage seam in
  `engine/tile-drainage.ts` (`[[land-water#Drainage]]`).
- Reuses `FROST_CROP_HARDINESS_C.elderberry` (new entry) with `blockWinterInjuryPctForCold`
  (`engine/water-rights.ts`); `recordBlockDiseasePressure`/`orchardReplantSuccessorPressure`
  (`engine/crop-quality.ts`); `freezing` and `canning` lines in `PROCESSING_LINES`
  (`processValueAddedBatch`); the cooler pattern (`engine/infrastructure-assets.ts`);
  `u_pick`/`offer_agritourism` (`engine/diversified-enterprises.ts`); direct channels
  (`engine/direct-channels.ts`).
- Genuinely new: the `elderberry` profile and provisional-register entry, a destemmer/juice processing line, a cultivar table (Adams, York, Nova, Bob Gordon and native selections), and a bird loss term.

Closest analogue: the blueberry block, as a multi-year berry shrub sold direct and processed,
with birds as a major loss. It is not a relabel: elderberry tolerates wet ground where
blueberries need acid soil, forms clusters that must be stripped and destemmed, and its main
value-added products are juice and syrup rather than fresh fruit.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: tolerant of heavier, wetter soils than most fruit, but still wants
  drainage; pH near neutral to slightly acidic (`estimate`); wet-bottom site selection is a
  real decision, not a footnote.
- Calendar: plant dormant in spring, dormant prune, bloom late May-June, harvest clusters
  August-September over several picks.
- Nutrients and water: moderate nitrogen, low input compared with brambles; wet sites need
  less irrigation, dry sites need drip during fruit fill.
- Pests and disease: cane cankers, powdery mildew, leaf spot and tomato ringspot virus; elder
  borer; cedar waxwings, robins and starlings can strip a planting; deer browse.
- Pollination: partially self-fruitful, but cross-pollination across cultivars improves set.
- Harvest form: whole clusters picked by hand when ripe (unripe berries carry cyanogenic
  compounds), then destemmed, frozen or pressed; destemming is the labour bottleneck.

## Implementation proposal

Staged so each stage is independently useful:

1. Profile-only stage: add `elderberry` to `PERENNIAL_PROFILES` with provisional values (see
   Economics), the hardiness entry and provisional id, and the yield/price constant in
   `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`.
2. Mechanics stage: add a pollinizer group, a bird loss term that netting can reduce (reusing
   the blueberry netting action), a wet-site quality factor that reads field drainage, a
   `juice` line in `PROCESSING_LINES` and a destemming labour step before `processValueAddedBatch`.
3. Calibration stage: yield, price, destemming hours, juice yield and price bands against
   Iowa grower, ISU Extension and processor data.

Absent features stay byte-identical: no opening field carries an elderberry block and the
new processing line is additive.

## Equipment and facilities

Tractor and mower, pruning tools, picking buckets, a destemmer, a press, a freezer or cooler,
and a delivery vehicle. Details and planned catalog rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md). A juice line
adds a pasteurizer; a winery path would share the grape crush equipment.

## Markets and buyers

- Direct: farm stands, farmers markets, CSAs, U-pick; processors and wineries for juice,
  concentrate, syrup and wine.
- Grocery and food-hub wholesale for frozen fruit and jelly; specialty buyers for syrup.

Perishability: fresh fruit is very short-lived; freezing and juice convert it into a storable
product, and the market for fresh elderberries is thin.

## Economics

Provisional only (`estimate`): bearing age (two to three), establishment cost per acre,
annual prune cost, yield per acre, fresh price per pound, juice yield and juice price. The
strawberry profile is a shape anchor, not a quote: `PERENNIAL_PROFILES.strawberry` carries
600,000 cents/acre, 14,000 lb/acre and 110 cents/lb, all provisional. Success means a planting
pays back only when the juice or syrup product is sold, and a bird or canker year is a real
loss.

## Data requests (external sources needed)

- ISU Extension elderberry cultivar and production publications; ISU trial yields.
- USDA NASS Iowa elderberry acreage, where collected; USDA AMS specialty fruit prices.
- Processor contract terms for juice, concentrate and syrup.
- Destemming and pressing labour hours per acre; bird loss estimates and netting cost.
- Juice yield ratio and pasteurized-juice shelf life.

Each missing number blocks calibration; until then the profile is provisional.

## lat.md call-outs

Existing: `[[crops#Orchard and perennial husbandry]]`,
`[[crops#Soil amendments and biologicals]]`, `[[land-water#Drainage]]`,
`[[land-water#Irrigation hazards and frost]]`, `[[marketing-channels#Direct channels]]`,
`[[crop-operations#Value-added processing]]`, `[[enterprise-economics#Ancillary income]]`,
`[[catalog#Catalog bundle]]`.

When implemented, add elderberry to the orchard profiles and a juice line to value-added processing. Do not add it to lat.md before implementation.

## Risks and open questions

- Birds can take a crop before a single pick; netting must be a real cost.
- Canker and virus can shorten a planting's life; unripe berries and stems must not enter the
  food product, and a thin fresh market means the processing line carries the economics.

1. Is elderberry sold fresh, frozen, or only as juice and syrup?
2. Is a pollinizer required for a realistic yield?
3. Is wet-site tolerance a yield bonus on wet fields or only a survival factor, and does
   elderberry wine belong here or in a separate winery path with grapes?

## Acceptance ideas

- Adding the elderberry profile leaves every existing opening and golden run byte-identical,
  and a block on a wet field survives where a less tolerant block would be injured.
- Birds reduce the harvest unless netting is paid for.
- Juice processing converts fruit into a lot with a longer shelf life, and a full cooler refuses it.
- The provisional register entry is stamped on every harvested elderberry lot.
