# Turkeys (animal)

Status: proposed, not implemented.
Priority: P1.
Group: similar.
Related: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Why Iowa

Iowa is one of the largest turkey-producing states in the country, with
confinement grow-out barns tied to integrators and in-state turkey processing.
Turkeys are also sold directly as holiday whole birds, at farmers markets, and
as breeding stock. A Central-Iowa benchmark that models layers and broilers but
not turkeys misses a major Iowa poultry enterprise and its distinct disease,
housing and marketing profile.

What the benchmark cannot test today: a seasonal processor contract with a
holiday demand spike, a poultry species with a much longer grow-out than
broilers, and a second HPAI-exposed species with different barn economics.

## Fit with the current system

- Reuses the poultry lifecycle in `engine/poultry.ts`
  (`registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`,
  `advanceHatcheryNight`) and its lat.md section
  `[[livestock#Poultry lifecycle and hatchery]]`.
- Reuses herd state, health, welfare, housing, feed reserves, withdrawal and
  mortality settlement (`engine/livestock.ts`, `engine/livestock-tick.ts`,
  `engine/housing.ts`, `engine/livestock-constants.ts`).
- Reuses the species chores `check_brooder`, `manage_litter` and
  `mortality_pickup` (`engine/species-husbandry.ts`).
- Reuses the brooder housing kind and the poultry HPAI night draw.
- Genuinely new: a turkey id in `ANIMAL_IDS` (`catalog/schemas.ts`), a housing
  cap and buy-side cap, a poult product and turkey meat product, a turkey
  genetics entry, a longer grow-out and heavier market weight, and holiday
  demand seasonality on the meat price.

Closest analogue: broilers. It is not a relabel because turkeys have a much
longer grow-out, higher feed intake, different litter and disease issues
(blackhead, HPAI), larger space per head, and a demand curve concentrated
around Thanksgiving and Christmas.

## Husbandry requirements

- Housing and space: confinement grow-out barns with litter, or range for
  small flocks. Brooder for poults, then grow-out. Space allowance is larger
  than broilers; culls and aggression need management.
- Feed and water: turkey starter, grower and finisher rations, plus grit and
  minerals. Feed conversion is worse than broilers, and feed is the dominant
  cost. Water demand scales with the heavier live weight.
- Breeding: natural mating or AI; incubation 28 days; poults are fragile for
  the first weeks (temperature, starve-out, water training).
- Health and husbandry: HPAI response, blackhead disease (a reason turkeys are
  not kept with chickens), coccidiosis, leg problems, beak and toe trimming as
  welfare-sensitive procedures. Reportable-disease and premises-ID rules
  mirror the poultry rules already modelled.
- Labour: brooding checks, litter management, daily mortality pickup, final
  catching and load-out crews.
- Manure and bedding: turkey litter is a saleable manure source; storage and
  spreading windows follow the existing manure rules.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `turkey` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: turkey row with feed, cycle,
     products, daily feed/water/product/manure and provenance tags.
   - `catalog/data/products/livestock.json`: `turkey` and `turkey-poult`
     products with provisional anchors.
   - `catalog/data/products/feed.json`: turkey starter/grower/finisher
     rations.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` with a turkey
     stage if the chain is species-keyed.
   - `catalog/data/genetics/genetics.json`: turkey sire/dam EPD rows.
   - Manure facility row for a turkey barn in the animals catalog.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.turkey` and the
     working constants for grow-out duration.
   - Buy-side cap in `tools/livestock/registry-livestock-sales.ts` and
     `engine/species-husbandry.ts` species mapping.
   - Poultry lifecycle: turkey incubation and grow-out durations, or a
     parameterised batch type rather than a layer/broiler switch.
   - Holiday demand multiplier on the turkey meat price in the market system.
3. Calibration stage: feed conversion, poult mortality, market weight and
   contract price bands against Iowa references.

Existing runs stay byte-identical because the species is absent from the
opening farm and no default herd references it.

## Equipment and facilities

- Brooder and grow-out barn with litter, feeders, waterers and ventilation.
- Backup generator and alarm for confinement barns (already modelled as
  infrastructure).
- Catching equipment, load-out crates and live haul.
- Truck transport to the processor.

Details and planned catalog rows:
[poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Markets and buyers

- Integrator/processor contracts for grow-out (the dominant Iowa model).
- Turkey processors for whole birds and parts.
- Direct holiday whole-bird sales, farmers markets and freezer trade.
- Poult hatcheries for breeding stock.
- Litter buyers (manure credit).

Perishability: fresh and frozen meat, holiday peaks, processor slots.

## Economics

Provisional only (`estimate`): poult cost, feed conversion, mortality, market
weight, contract payment per live pound, holiday whole-bird premium. All
values need a calibration pass against USDA NASS Iowa turkey inventory and
production, processor contract terms, and ISU Extension enterprise budgets.
Success criterion: modelled feed cost and returns fall within a plausible band
of an Iowa turkey grow-out budget, and no single season can be farmed as a
risk-free arbitrage.

## Data requests (external sources needed)

- USDA NASS Iowa turkey inventory, production and value series.
- USDA AMS turkey price series (whole bird, hen, tom, parts).
- ISU Extension turkey or poultry enterprise budget.
- Poult prices and hatchery terms.
- Typical integrator contract structure (payment per pound, feed conversion
  bonus, condemnations, HPAI indemnity).
- HPAI response rules for Iowa turkey premises (Iowa DNR/IDALS, USDA APHIS).
- Feed ration formulations and prices.

Each missing number blocks a calibration claim: without them the doc stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing:

- `[[livestock#Poultry lifecycle and hatchery]]`
- `[[livestock#Herds]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[livestock-systems#Disease and health]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`

When implemented, update those sections and add a short turkey note to the
poultry lifecycle section. Do not add it to lat.md before implementation.

## Risks and open questions

- HPAI can wipe out a flock; the benchmark must not make disease free money.
- Welfare concerns around confinement, beak/toe trimming and stocking density.
- Processor concentration means a contract can dominate the enterprise.
- Blackhead disease makes co-housing with chickens a real constraint.

1. Is the Iowa model integrator-owned birds with a grow-out fee, or an
   independent producer selling to the processor?
2. Should turkeys share the poultry cycle seam or get their own batch type?
3. Is the holiday price spike driven by a calendar multiplier or by a demand
   curve with storage (frozen carryover)?

## Acceptance ideas

- Adding the turkey catalog rows leaves every existing opening and golden run
  byte-identical.
- A turkey batch cannot exceed its housing cap through a tool argument.
- HPAI exposure can trigger a quarantine order and a sale block, and the
  insurance path responds.
- A holiday-sale scenario earns more than an off-season sale of the same
  weight, and frozen carryover costs are paid.
- Feed conversion and mortality invariants hold across a 200-seed sweep.
