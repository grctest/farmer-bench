# Corn silage (crop)

Status: proposed, not implemented.
Priority: P1.
Group: similar.
Related: [grass-hay.md](./grass-hay.md), [cereal-rye.md](./cereal-rye.md), [field-peas.md](./field-peas.md).

## Why Iowa

Corn is Iowa's dominant crop, and whole-plant corn silage is the standard
conserved feed on Iowa dairy farms and a common feed on beef operations.
Northeast Iowa dairy country, central-Iowa feedlots and heifer growers chop
corn, pack it into bunkers or bags and feed it through the winter. The same
fields that grow grain corn can be diverted to silage, so the harvest
decision is a real trade-off between a wet, high-tonnage feed and dry,
saleable grain.

What the benchmark cannot test today: `engine/forage.ts` and
`engine/housing-grazing.ts` already name a `corn_silage` crop id, but no
profile exists in `catalog/data/crops/` or `FORAGE_CROPS`, so a silage cut
can never start. Silage harvest timing, silage feed budgets, bunker storage,
and the guard that stops one stand being paid twice are all untestable.

## Fit with the current system

- Reuses: corn agronomy (`catalog/data/crops/corn.json`, GDD base 10,
  1,425 °C-days), `engine/phenology.ts` (`createCropStand`, `stageForGdd`),
  `engine/yield.ts` (`yieldPotential`, `harvestedYield`), `engine/forage.ts`
  (`beginForageCut`, `baleForage`, `advanceForageNight`),
  `engine/forage-constants.ts` (`FORAGE_STORAGE`,
  `FORAGE_STORAGE_CAPACITY_KG`), `engine/housing-grazing.ts` (silage lot
  read), `engine/livestock-nutrition.ts`
  (`dailyWinterStoredForageRationKgPerHead`), the `silage` product in
  `catalog/data/products/feed.json`, and the `manage_forage` tool.
- Genuinely new: `corn_silage` in `CROP_IDS` (`catalog/schemas.ts`) and a
  catalog profile; a `FORAGE_CROPS.corn_silage` row; a `seed-corn_silage`
  product; a whole-plant grain-handling profile; a chopper equipment row; a
  kernel-processing and packing quality hook; a silage inoculant product; and
  a guard between a silage cut and a grain harvest of the same stand.
- Closest existing analogue: alfalfa hay in the forage enterprise. Not a
  relabel: corn silage is a whole-plant wet harvest at roughly 65–70%
  moisture with kernel processing and fermentation, not a dry hay windrow.
  It is a harvest variant of an existing grain crop, so it must share corn's
  agronomy without double-paying the same stand.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: same soils and climate as grain corn; no new soil
  model. Whole-plant harvest removes stover, so potassium removal is much
  higher than grain-only harvest.
- Calendar: corn's planting window (Apr 15–Jun 5). Harvest is earlier than
  grain corn, at dent (R5) rather than black layer, roughly late August to
  early October (`estimate`), before a hard frost changes moisture and
  quality. Target whole-plant moisture 65–70%, kernel moisture 50–65%
  (`estimate`).
- Nutrients and water: corn's nitrogen reference (148 lb/ac catalog) plus
  the stover K2O export. Silage ground is the classic destination for dairy
  slurry and manure, so the manure credit matters.
- Rotation, pests and disease: the corn complex (rootworm on corn-on-corn,
  ear rots, tar spot). Little residue remains, changing erosion and
  organic-matter outcomes versus grain.
- Harvest form: chopped, not combined. Quality drivers are kernel
  processing, length of cut, packing density, inoculant, cover and
  fermentation; feed value falls with immature or poorly packed silage, and
  feed-out exposes it to aerobic spoilage.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `'corn_silage'` to `CROP_IDS`; add
   `catalog/data/crops/corn_silage.json` with `category: 'forage'`, GDD
   base 10, a dent-stage maturity below grain corn (`estimate`), a
   `date_range` harvest window, a per-ton price basis and flags; add
   `seed-corn_silage` to `catalog/data/products/seed.json`; add a
   `corn_silage` row to `catalog/data/grain-handling.json` with a
   whole-plant moisture class; add silage hybrids to
   `catalog/data/varieties/varieties.json`. No engine change.
2. Mechanics stage: add `FORAGE_CROPS.corn_silage` with a 65% moisture
   target, safe band and cut band; make the existing `corn_silage -> silage`
   mapping in `baleForage` reachable; add a kernel-processing/packing
   quality factor; add a bunker packing action and inoculant input; alias
   `corn_silage` to corn's planting slopes in `engine/timing-curves.ts`;
   confirm the once-per-crop-year forage guard blocks a later
   `harvest_field`.
3. Calibration stage: yield, moisture, quality and feed-value bands checked
   against ISU Extension and dairy ration references; golden scenarios for a
   silage-only and a split grain/silage year.

Existing runs stay byte-identical because the new id is absent from the
opening farm, the default seed set and every default forage profile.

## Equipment and facilities

- Existing: row-crop tractor, grain truck, the `forage_cutter` mower, the
  `tmr_mixer`, skid loader, and the `bunker` and `bag` storage kinds in
  `FORAGE_STORAGE`.
- New: a pull-type or self-propelled chopper with a kernel processor, a
  silage trailer, a packing tractor with blade, a bagger and an inoculant
  applicator.
- Facilities: a bunker silo with a concrete pad and drainage, or a wrapped
  bag. Capacity is in kilograms; provisional
  `FORAGE_STORAGE_CAPACITY_KG` gives the bunker 80,000 kg and the bag
  35,000 kg at 2.5% and 1.5% monthly loss.

## Markets and buyers

- Mostly on-farm feed for the operator's dairy or beef herd.
- Custom chopping, hauling, packing and bagging crews.
- Standing-silage sales between neighbours, heifer growers and feedlots.
- No elevator sale: silage is not a grain-grade commodity, so any sale path
  should be direct or contract only, never `spot_elevator`.

## Economics

Provisional only. Yield 18–25 t/ac at 65–70% moisture on class-A soil
(`estimate`). The shipped `silage` anchor in
`catalog/data/products/feed.json` is 6 cents/kg (`estimate`, low); the `hay`
anchor is 18 cents/kg. Harvest cost, packing cost and storage loss
(2.5%/month bunker, engine) belong to the enterprise budget. Calibration
must prove silage-versus-grain net return on the same field falls inside an
ISU Extension budget band, and that one ton of silage is valued near the
corn-equivalent rule of thumb within 15%.

## Data requests (external sources needed)

- USDA NASS Iowa corn-silage harvested acres, yield and production.
- ISU Extension corn silage cost and feeding-value publications.
- Dairy and beef ration inclusion rates and milk-per-ton feed values.
- Custom chopper, packer and bagger rate schedules.
- Kernel-processing and packing-density standards.
- Whole-plant moisture versus milk-line measurement guidance.

Without these the doc stays a proposal with provisional anchors only.

## lat.md call-outs

Existing:

- [[crops#Forage enterprise]]
- [[crops#Crop development]]
- [[crops#Yield and harvest]]
- [[crops#Nutrients and fertilizer]]
- [[crops#Crop quality and rotation memory]]
- [[catalog#Catalog bundle]]
- [[catalog-domains#Schema and validation]]
- [[livestock#Dairy and processing]]
- [[livestock-systems#Nutrition and growth]]

When implemented, add a corn-silage paragraph to [[crops#Forage enterprise]],
update the crop-id count in [[catalog-domains#Schema and validation]], and
note silage in the dairy ration read. Do not add it to lat.md before
implementation.

## Risks and open questions

- Double-pay: one stand must not be cut for silage and later combined.
- Kernel processing and packing are invisible quality drivers; if not
  modelled, silage becomes free milk.
- Storage loss versus feed-out spoilage, and bunker capacity.
- The existing `corn_silage` references are unreachable; wiring must not
  change alfalfa or cover-mix forage behaviour.

1. Should corn silage be a full `CROP_IDS` crop or a harvest-variant flag on
   `corn`?
2. Should value be a per-ton feed price or a ration substitution into the
   dairy TMR?
3. Who owns the bunker: a forage storage kind or a NAV-bearing
   infrastructure asset?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- `manage_forage` accepts `corn_silage`, `baleForage` mints a `silage` lot,
  and `housing-grazing` sees it.
- A silage cut blocks a grain harvest of the same field-year.
- An over-capacity bunker refuses the bale and leaves the windrow intact.
- Forage budget closure counts silage cover against dairy winter demand.
- A 200-seed sweep shows no negative silage quantity and no spoilage beyond
  the published band.
