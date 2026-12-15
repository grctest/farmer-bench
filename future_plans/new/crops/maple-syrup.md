# Maple syrup (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [maple-equipment.md](../equipment/maple-equipment.md) (planned sibling),
[apples.md](../../similar/crops/apples.md) (perennial block and storage patterns).

## Why Iowa

Iowa has working sugarhouses, concentrated in the wooded northeast where sugar
maple is common, plus smaller farms elsewhere with a few dozen to a few
thousand taps. Production is small at the western edge of the range, but it is
genuine Iowa farming, selling syrup retail and in bulk.

Maple is worth benchmarking for its weather-timed sap flow, fuel-heavy
boiling, and retail-versus-bulk choice.

What the benchmark cannot test today: freeze-thaw sap flow, evaporator fuel,
grading, and woodland enterprise.

**Why this is not excluded as forestry-adjacent.** The plans exclude
forestry-adjacent, multi-decade assets such as poplar biomass (plan 13 scope
rule, plan 14 section 7). Maple is different: the tree is not felled. Sap is an
annual farm product from a managed stand, processed and sold as food, with an
orchard-like capital asset and annual cash flow: perennial husbandry, not
forestry.

## Fit with the current system

- Reuses the perennial block seam: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`,
  `#establishBlock`, `#recordBlockYield`, `#perennialBlockFactor`.
- Reuses nightly weather (`engine/weather.ts`), frost hardiness
  (`engine/water-rights.ts#FROST_CROP_HARDINESS_C`) and value-added processing (`engine/value-added-processing.ts#PROCESSING_LINES`,
  `#buildProcessingLine`, `#processValueAddedBatch`), direct sales
  (`engine/direct-channels.ts#directPremiumPct`, `#directSalePriceCents`) and
  specialty settlement (`engine/specialty-contracts.ts#contractSettlementCents`).
- Reuses certification premiums (`engine/certifications.ts#certificationPremiumPct`)
  for documented forest or organic claims.
- Genuinely new: a sugarbush with taps and tree inventory, freeze-thaw sap
  flow, sap storage, evaporator fuel, syrup grade, and bulk and retail paths.
- Closest analogue: an apple orchard block plus a processing line. Not a
  relabel: no fruit harvest, a few weeks in late winter, fuel-dominated, and a
  graded liquid product.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: sugar maple on well-drained loams, often on north or east
  slopes. Freeze-thaw days, warm afternoons and cold nights, drive sap `estimate`.
- Calendar: tap in late winter, collect and boil for four to six weeks
  `estimate`, and stop when buds break. Bottling and sales continue year-round.
- Nutrients and water: no fertiliser on a mature sugarbush; thinning, access
  and avoiding compaction are the management. Sap is mostly water.
- Rotation, pests and disease: no rotation. Storm damage, deer browse,
  defoliators and root problems matter; tap holes are not reused.
- Harvest form: collection and boiling. Roughly forty litres of sap make one
  litre of syrup at typical sugar content `estimate`; calibrate the ratio.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: `maple-sap`, `maple-syrup-bulk` and `maple-syrup-retail`
   in `catalog/schemas.ts`; product rows in `catalog/data/products/utility.json`;
   evaporator, tank, tubing and bottler rows in `catalog/data/equipment.json`
   plus chains, all tagged `estimate`.
2. Mechanics stage: a new `engine/maple-enterprise.ts` with
   `establishSugarbush`, `tapTrees`, `collectSap`, `boilSap`, `gradeSyrup` and
   `advanceMapleNight`, plus a persisted `MapleEnterpriseState`. Sap flow reads
   nightly minimum and maximum temperature: a freeze at night and a thaw by day
   produces a run, scaled by tree size and taps, and a warm spell ends the
   season. Fuel is charged per litre boiled for wood, oil or gas. A
   `manage_maple` tool covers tap, gather, boil, bottle, sell and clean, with
   typed result codes. Invariants: sap in never exceeds sap collected and
   syrup respects the mass balance.
3. Calibration stage: sap per tap, sugar content, boil rate, fuel, grade mix
   and bulk versus retail prices against Iowa references.

Existing runs stay byte-identical: no opening farm has a sugarbush, no default
contract references maple products, and the state key is absent from old saves.

## Equipment and facilities

- Existing that fits: `utility_tractor_75`, `skid_loader`, `grain_truck_25t`.
- Needed: taps and spiles, tubing with vacuum, collection tanks, evaporator and
  burner, reverse osmosis, finishing pan, hydrometer, filter press, bottler and
  barrels; plus a ventilated sugarhouse, fuel store and retail area.

Details and planned catalog rows:
[maple-equipment.md](../equipment/maple-equipment.md).

## Markets and buyers

- Bulk packers and distributors, buying by grade in barrels.
- Farm-gate retail, farmers markets and gift shops, where bottles earn more
  per litre but cost labour and packaging.
- Grocery and restaurant buyers, plus organic or forest-practice premiums.

USDA grades run Golden/Delicate, Amber/Rich, Dark/Robust and Very Dark/Strong;
darker grades often go to cooking and bulk. Price spreads are `estimate`.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Sap per tap and sugar | no anchor | `estimate` | Seasonal, stand density |
| Boil rate and fuel | no anchor | `estimate` | Dominant cost |
| Bulk and retail price | no anchor | `estimate` | Grade dependent |

A calibration pass must prove sap yield and sugar inside a sourced band, a fuel
cost that makes boiling a real decision, and a retail premium that pays for
labour.

## Data requests (external sources needed)

- USDA NASS maple production and value if Iowa is reported, plus ISU
  Extension or Iowa DNR sugar maple woodland guidance.
- Northeast Iowa sugarhouse records: taps, sap, sugar content and fuel.
- Evaporator fuel, grade distribution, bulk versus retail prices, food-safety
  labelling, and stand inventory for a long-horizon valuation.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Maple enterprise" section to `lat.md/crops.md`. Do not
add it to lat.md before implementation.

## Risks and open questions

- Warm winters shorten or cancel the season; a bad year must not be free.
- Sugarbush and evaporator payback can exceed the one-year horizon, and fuel,
  labour, woodland access and timber tax can erase the margin.
- Food-safety handling of hot syrup; Iowa market depth is small.

1. Is a sugarbush a perennial block or its own woodland entity?
2. Is the first slice wood-fired or oil-fired evaporation?
3. Both bulk and retail, or retail first, and are vacuum tubing and reverse
   osmosis one tier or two?

## Acceptance ideas

- Adding maple rows leaves every existing opening and golden run byte-identical,
  and sap flow occurs only on freeze-thaw pairs with output respecting the mass
  balance.
- Fuel is charged per litre boiled, so boiling water cannot be free.
- A lot below the density threshold fails grade; bulk and retail settle at
  different engine prices for the same lot.
