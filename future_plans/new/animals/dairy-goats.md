# Dairy goats (animal)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [dairy-goat-equipment.md](../equipment/dairy-goat-equipment.md), [meat goats](../../similar/animals/meat-goats.md).

## Why Iowa

Iowa has a genuine small-farm dairy-goat sector: milking herds of roughly
two to six dozen does (`estimate`), farmstead creameries making chevre, feta
and aged tomme, and yogurt and soap sidelines sold at farmers markets,
grocery co-ops and restaurants, concentrated around Des Moines and eastern
Iowa. It is tiny next to the Iowa dairy-cow industry, but it is commercial
farming, and it is the one Iowa dairy where on-farm processing is the normal
business model.

The benchmark cannot test today: spring-kidding seasonality, twice-daily milking at small scale, a cow-sized tank shrunk to a goat tank, a cheese room with a Grade A versus Grade B licensing choice, and goat health (CAE, scrapie, barber-pole worm) that differs from sheep and cows.

## Fit with the current system

- Reuses the dairy daily mechanics in `engine/dairy-operations.ts`
  (`dailyMilkKg`, `lactationCurveFraction`, `milkGrade`, `milkAndBlock`,
  `milkOutletBlock`, `dairyTankTick`, `tankDumpNotice`, `shouldDryOff`,
  `deriveMilkComponents`, `milkSccDiscountFactor`, `bulkTankOccupancyLitres`)
  and `[[livestock#Dairy and processing]]`.
- Reuses the cheese line: `PROCESSING_LINES.cheese` in
  `engine/value-added-processing.ts` already takes `milk`, with
  `processValueAddedBatch`, `buildProcessingLine`, `advanceProcessingNight`
  and `finishedGoodSaleGate` handling batches, shelf life and withdrawal.
- Reuses herd state, detail levels, withdrawal and food-safety gates
  (`engine/livestock.ts`, `engine/livestock-detail-tick.ts`,
  `engine/food-safety.ts`), and small-ruminant husbandry: `detailKindFor` in
  `engine/species-husbandry.ts` already maps `'goat'` and `'doe'` to
  `small_ruminant`, with `hoof_check` and `parasite_check` in
  `SPECIES_CHORES`.
- Reuses existing doe numbers: `BREEDING_WINDOWS.doe` (150-day gestation) in `engine/livestock-breeding.ts` and `REBREEDING_WAIT_DAYS.doe` in `engine/dairy-operations.ts`.
- Genuinely new: a `dairy_goat` id in `ANIMAL_IDS`, a species profile for the cow-shaped dairy math, goat-scale parlor and tank, Grade A/B licensing, yogurt and soap lines, goat health, and seasonal kidding with kids as a sale product.

Closest analogue: dairy cows. Not a relabel: goats are seasonal breeders with a smaller tank and parlor, different milk composition and SCC baselines, and farmstead processing that cow dairies rarely run.

## Agronomy or husbandry requirements

Animals:

- Breeds: Alpine, Saanen, Oberhasli and Toggenburg for volume, Nubian and LaMancha for butterfat, Nigerian Dwarf on homesteads.
- Housing and space: milking barn with tie or stanchion stalls, kidding pens, a small parlor, loafing area and dry bedding. Pasture needs goat-tight woven-wire fencing with an electric offset strand; goats escape sheep-tight fence.
- Feed and water: hay and pasture or browse as the base, copper-bearing goat mineral (sheep mineral is deliberately copper-free), grain at milking and in late gestation. Troughs must be cleaned; goats refuse fouled water.
- Breeding: seasonal, short-day breeders. Bucks are fenced separately, does
  carry one to three kids, and gestation is 150 days per the existing doe
  window. Kidding is watched, kids are disbudded, and colostrum is fed within
  hours; heat-treated colostrum is the standard CAE control.
- Health and husbandry: CAE, Johne's, CL, mastitis with a naturally higher
  SCC than cows, barber-pole worm scored by FAMACHA, coccidiosis in kids,
  foot rot, ketosis and pregnancy toxaemia. Scrapie is regulated in goats as
  in sheep, but `scrapie_tag` is currently sheep-only.
- Labour: milking twice daily, kidding watch, feeding, fencing, cheese making and cleaning. Milking is non-deferrable, exactly as for cows.
- Manure and bedding: dry pellets plus bedding, composted or spread under the same storage and winter-window rules as other livestock manure.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `dairy_goat` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: a `dairy_goat` row (small parlor and tank housing, hay/goat-grain/goat-mineral feed, milk/kid/cull-doe/manure products, cycle, daily feed/water/manure, estimate provenance) plus `facility_dairy_goat_barn`.
   - `catalog/data/products/livestock.json`: `goat-milk`, `goat-kid`, `cull-doe`; `catalog/data/products/feed.json`: `goat-grain`, `goat-mineral`.
   - `catalog/data/chains/chains.json`: a `dairy-goat-day` chain (milk, cool, kid care, make cheese, sell); `catalog/data/genetics/`: Alpine/Nubian/LaMancha/Saanen rows; `catalog/data/equipment.json`: `goat_milking_parlor`, `goat_bulk_tank`, `cheese_vat`, `cheese_press`.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.dairy_goat`, with the mirrored buy-side caps in `tools/livestock/registry-livestock-sales.ts` kept in sync through `divergentHerdCapacitySpecies`.
   - `engine/dairy-operations.ts`: turn the cow constants into a
     `DairySpeciesProfile` (lactation days, dry period, peak yield, component
     bases, SCC thresholds, tank litres, milking sessions) and thread it
     through `lactationCurveFraction`, `dailyMilkKg`, `shouldDryOff`,
     `milkAndBlock`, `milkSccDiscountFactor`, `deriveMilkComponents` and
     `bulkTankOccupancyLitres`. The cow profile stays the default, so existing
     runs stay byte-identical; `engine/calibrated-livestock.ts` gains the goat
     block behind `woodLactationYieldLbPerDay`.
   - `tools/registry/animal-care.ts`: `manage_dairy` filters
     `speciesId === 'dairy_cow'`; replace that with the profile lookup.
     `engine/livestock-breeding.ts#herdBreedingSpecies` and
     `engine/advanced-reproduction.ts#breedable` add the doe class (their
     return types currently stop at cow/ewe/sow and cow/ewe).
   - `engine/livestock-detail-tick.ts#perHeadDairyAuthority` and
     `engine/livestock-cohorts.ts#cullClassForHerd`: goat SCC thresholds and
     cull classes. `engine/species-husbandry.ts`: let `scrapie_tag` write
     `animalTag` for goats and add `check_kidding` and `disbud_kids`.
   - `engine/value-added-processing.ts`: add `yogurt` and `soap` lines and a small farmstead cheese line (the current line is 120 kg/day and 9,000,000 cents of capital).
   - Grade A/B licensing: a persisted `dairyProcessorLicense` gated in `milkOutletBlock`, backed by certification definitions in `engine/certifications.ts` and `catalog/data/certifications/`.
3. Calibration stage: doe yield and persistency, SCC distribution, kidding rate, cheese yield, feed intake and prices against Iowa references.

Existing runs stay byte-identical because no opening herd uses the species, the cow profile remains the default, and no default chain or product references the new rows.

## Equipment and facilities

- Small milking parlor and machine; goat-sized bulk tank.
- Cheese vat, press, curd knife, molds, brine and a temperature/humidity-controlled aging space; pasteurizer, creamery sinks, walk-in cooler and a licensed processing room.
- Kidding pens, disbudding box, hoof trimmers, fencing, hay storage and a covered feeder.

Details and planned catalog rows: [dairy-goat-equipment.md](../equipment/dairy-goat-equipment.md).

## Markets and buyers

- Grade A fluid milk, raw or pasteurized under an Iowa dairy licence, and Grade B manufacturing milk going into on-farm cheese.
- Farmstead cheese, yogurt and butter at farmers markets, grocery co-ops, restaurants and CSAs; soap and other non-food milk products.
- Kids sold for meat, as dairy replacements or as breeding stock; cull does and bucks through auction.

Raw milk lasts days, fresh cheese weeks, aged cheese months, soap is shelf-stable. Spring kidding creates a milk flush the cheese room must absorb or the milk is dumped.

## Economics

Provisional only (`estimate`): doe purchase price, daily milk per doe, feed
per doe, parlor and tank cost, cheese-room capital, kid value and soap
margin. The existing cheese line anchors the shape: `yieldRatio` 0.11,
`capacityKgPerDay` 120, `capitalCents` 9,000,000 and
`salePriceCentsPerKg` 8,500, all provisional in
`engine/value-added-processing.ts`; the milk catalog anchor is 42 cents/lb.
Calibration must show a small farm covers feed, labour and licensing without
one premium outlet, and that the seasonal flush is a real decision rather
than free money.

## Data requests (external sources needed)

- USDA NASS Iowa goat inventory, milk production and value series.
- ISU Extension dairy-goat or small-dairy enterprise budget.
- Iowa dairy licensing rules from IDALS: Grade A versus Grade B, on-farm processing and raw-milk sales limits.
- USDA APHIS scrapie rules for goats and CAE control guidance.
- Breed association data (Alpine, Nubian, LaMancha, Saanen), goat milk composition, SCC baselines, cheese yields and equipment prices.

Each missing number blocks a calibration claim; the tagged `estimate` figures above (herd size, kid count, tank size) stay placeholders until a source supplies a real value.

## lat.md call-outs

Existing:

- `[[livestock#Dairy and processing]]`
- `[[livestock#Herds]]`
- `[[livestock#Detail levels]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[livestock-systems#Genetics and breeding]]`
- `[[livestock-systems#Disease and health]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[compliance-trade#Food safety]]`
- `[[compliance-trade#Certifications]]`
- `[[marketing-channels#Direct channels]]`
- `[[environmental-systems#Manure management]]`
- `[[events-markets#Markets and prices]]`
- `[[enterprise-economics#Chains and sale paths]]`
- `[[finance#Credit and debt]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a dairy-goat note to `[[livestock#Dairy and processing]]`, goat health to `[[livestock-systems#Species-specific husbandry]]`, and the Grade A/B licence to `[[compliance-trade#Food safety]]`. Do not edit lat.md before implementation.

## Risks and open questions

- The goat-milk market is thin; one buyer can dominate the enterprise.
- Licensing and food-safety rules can make or break on-farm processing.
- CAE, scrapie and parasites are real biological risks, not style.
- Disbudding and milking welfare are sensitive; the benchmark must not reward neglect.
- Cheese aging is inventory the shelf-life model treats as spoilage unless a distinct aging state is added.

1. Is the Iowa model a Grade A fluid-milk dairy, a Grade B cheese dairy, or both?
2. Should the dairy seam take a species profile, or should goats get their own dairy module?
3. Is the cheese room a value-added line or a licensed processing plant with inspections?
4. Do kids count as a product sale, a replacement herd, or both?

## Acceptance ideas

- Adding the dairy-goat rows leaves every existing opening and golden run byte-identical.
- A goat herd cannot exceed its housing cap through a tool argument.
- Tank occupancy is enforced in litres at the goat tank capacity, and a sale frees space.
- Milk sale is blocked by withdrawal, warm tank or a missing licence, and the block names the enabling tool.
- A cheese batch inherits its source lot's withdrawal and spoilage gates.
- Kidding is seasonal, and a spring flush without cheese capacity leads to a priced dump rather than a hidden loss.
- Goat SCC thresholds differ from cow thresholds and come from one profile.
