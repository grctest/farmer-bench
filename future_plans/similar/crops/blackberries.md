# Blackberries (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [raspberries.md](./raspberries.md), [blueberries.md](./blueberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Iowa U-pick farms, farmers markets and gardens grow blackberries, but central Iowa winters
sit at the cold margin of the bramble range: floricanes are killed or injured in cold snaps,
so growers use hardy erect types, row covers or high tunnels. The register deferred them as
"marginal Iowa hardiness"; this document records the case because overwintering is what a
benchmark should price. Untestable today: winter survival that depends on a structure, cane
removal, spotted wing drosophila pressure, U-pick pricing or cooling.

## Fit with the current system

- Reuses `engine/perennial-blocks.ts`: a `blackberry` row in `PERENNIAL_PROFILES` shaped like
  the existing apple, grape, peach, cherry and strawberry rows, plus the block functions and
  tools (`establishBlock`, `pruneBlock`, `harvestBlock`, `recordBlockYield`,
  `perennialBlockFactor`, `perennialBlockAlerts`, `sellPerennialFruitLot`,
  `disposePerennialFruitLot`). The `hedgerow` and `t_trellis` training systems come from
  [raspberries.md](./raspberries.md), added once to `TRAINING_SYSTEMS` and
  `TRAINING_SYSTEM_FACTORS` for every bramble.
- Reuses `FROST_CROP_HARDINESS_C.blackberry` (new entry) with `blockWinterInjuryPctForCold`
  (`engine/water-rights.ts`); the `high_tunnel` kind (`engine/protected-cultivation.ts`);
  `recordBlockDiseasePressure` (`engine/crop-quality.ts`); `u_pick` and `offer_agritourism`
  (`engine/diversified-enterprises.ts`); direct channels (`engine/direct-channels.ts`); the
  cooler pattern (`engine/infrastructure-assets.ts`); freezing and canning lines
  (`engine/value-added-processing.ts`).
- Genuinely new: the `blackberry` profile and provisional-register entry, a tunnel hardiness modifier, variety data and cane removal if raspberries does not land it first.

Closest analogue: the raspberry block. Not a relabel: blackberries are larger, firmer and
later, many types are semi-trailing and need a trellis, winter injury is more decisive, and a
tunnel is often the difference between a crop and a loss.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained loam, pH around 6-6.5 (`estimate`), winter wind
  protection. Hardiness is the binding risk; chill hours are modest (`estimate`).
- Calendar: plant dormant canes in spring, dormant prune, remove spent floricanes after
  harvest, pick every few days from July-August (floricane) or later (primocane).
- Nutrients and water: moderate N, potassium for fruit, drip during fruit swell; excess N
  invites cane disease and winter injury.
- Pests and disease: avoid old bramble or strawberry ground. Cane blight, anthracnose,
  orange rust, crown gall, phytophthora root rot; spotted wing drosophila, cane borer, mites;
  birds and deer. Self-fertile, but bees improve set, so no pollinizer row is required.
- Harvest form: repeated hand picks into shallow containers, rapid cooling, U-pick shifting
  much of the labour to customers.

Varieties: erect thornless types such as Navaho and Triple Crown, semi-erect types such as
Chester, and primocane types such as Prime-Ark; Iowa trials are a data request.

## Implementation proposal

Staged so each stage is independently useful:

1. Profile-only stage: add `blackberry` to `PERENNIAL_PROFILES` with provisional values (see
   Economics), add the frost hardiness entry and provisional id, register the yield and price
   constant in `catalog/provisional.ts#PROVISIONAL_REGISTER` and
   `catalog/source-register.ts#SOURCE_REGISTER`. No new tool or state field.
2. Mechanics stage: let an established `high_tunnel` raise effective hardiness in
   `blockWinterInjuryPctForCold` (bounded, paid as capital and upkeep), add cane removal if
   raspberries has not, and add `blackberry` to the freezing and canning input aliases plus a
   U-pick channel that prices picked pounds.
3. Calibration stage: yield, price, establishment cost, tunnel payback and winter-injury
   bands against Iowa grower and ISU Extension data.

Absent features stay byte-identical: no opening field carries a blackberry block, the new
training ids change no existing factors, and a field without a tunnel keeps the current
injury path.

## Equipment and facilities

Tractor and mower, trellis posts and wire, pruning loppers, picking trays and shallow flats, a
forced-air cooler and a delivery vehicle. A tunnel adds hoops, poly cover and venting with a
recurring cover-replacement cost. Details and planned catalog rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- U-pick customers and farm stands; farmers markets, CSAs and restaurants.
- Grocery and food-hub wholesale when volume and cooling allow.
- On-farm jam and frozen-fruit value addition.

Perishability: blackberries are fragile and short-lived; a missed cooling step can make a lot
unsaleable, and the harvest window is short.

## Economics

Provisional only (`estimate`): chill hours, bearing age, establishment cost per acre, tunnel
capital per acre, annual prune and thin cost, yield per acre and price per pound.
`PERENNIAL_PROFILES.strawberry` is a repo anchor for shape, not a quote: 600,000 cents/acre
establishment, 14,000 lb/acre, 110 cents/lb, all provisional. Success means a block repays
establishment inside the horizon only when well managed and well sold, and a winter-kill year
is a real loss.

## Data requests (external sources needed)

- ISU Extension bramble production publication and Iowa variety trial data.
- USDA NASS Iowa blackberry acreage and value, where published; USDA AMS berry prices.
- Hardiness and chill-hour data for erect, semi-erect and primocane types.
- Spotted wing drosophila thresholds, spray costs, tunnel cost and cover life.
- Picker productivity, cooling costs and U-pick pricing.

Each missing number blocks calibration; until then the profile is provisional.

## lat.md call-outs

Existing: `[[crops#Orchard and perennial husbandry]]`,
`[[land-water#Irrigation hazards and frost]]`, `[[marketing-channels#Direct channels]]`,
`[[enterprise-economics#Ancillary income]]`,
`[[crop-operations#Specialty post-harvest and protected cultivation]]`,
`[[crop-operations#Value-added processing]]`, `[[catalog#Catalog bundle]]`.

When implemented, add blackberry to the published orchard profiles and note the tunnel
hardiness modifier. Do not add it to lat.md before implementation.

## Risks and open questions

- Winter injury can erase a crop; the benchmark must not make a tunnel free insurance.
  Spotted wing drosophila can also make late fruit unmarketable without a program.
- A one-profile-fits-all row may hide erect versus semi-trailing differences, and hand-pick
  labour and perishability may dominate every other decision.

1. Is tunnel production a structure on the block field or a separate block type?
2. Does the profile default to floricane or primocane bearing?
3. Do thornless types get a labour saving and a lower hardiness band?
4. Is cane removal a prune action or a separate care action shared with raspberries?

## Acceptance ideas

- Adding the blackberry profile leaves every existing opening and golden run byte-identical.
- A block cannot harvest before its bearing age and cannot harvest twice in one year.
- A tunnel reduces priced winter injury within its published band and charges capital and upkeep.
- A winter-kill year drags the block factor until paid pruning, and skipped years persist.
- The provisional register entry is stamped on every harvested blackberry lot.
