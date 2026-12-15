# Poultry additions equipment (equipment)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [turkeys](../animals/turkeys.md), [ducks](../animals/ducks.md), [geese](../animals/geese.md), [quail](../animals/quail.md), [pheasants](../animals/pheasants.md).

## Why Iowa

Iowa is a major turkey-producing state, and small waterfowl flocks, game-bird farms and licensed hunting preserves are spread across the state. The benchmark already models layers and broilers, and the species documents add turkeys, ducks, geese, quail and pheasants, but the equipment catalog has almost no poultry-specific capital: no brooder heaters, waterers, range shelters, catching crates, flight pens or on-farm processing gear.

What the benchmark cannot test today: whether spending on brooding and watering capacity pays back, how catching and live-haul labour is bounded, and how a flight pen or processing set changes a game-bird enterprise. Without those rows the poultry lifecycle is a herd model with an unpriced facility layer.

## Fit with the current system

- Reuses: brooder and pen housing kinds (`engine/housing.ts#HOUSING_KINDS`, `engine/housing.ts#HOUSING_GUIDE_MATRIX`), the poultry lifecycle (`engine/poultry.ts#registerPoultryCycle`, `engine/poultry.ts#placeChicks`, `engine/poultry.ts#setIncubatorEggs`), the species chores `check_brooder`, `manage_litter`, `collect_eggs` and `mortality_pickup` (`engine/species-husbandry.ts#SPECIES_CHORES`), manure facilities, the skid loader for litter, the grain truck for haul, and the baler for bedding.
- Genuinely new: equipment rows for brooding, watering, catching, flight pens and processing; a small capabilities vocabulary (`tend_poultry`, `water_poultry`, `catch_poultry`, `process_poultry`); and capacity that scales by birds rather than acres.
- Closest existing analogue: the milking parlor and bulk tank, yard-only `specialist` facilities that gate an animal enterprise, and the TMR mixer, a `specialist` with `construct`. Not a relabel: poultry capital is cheap, modular and bird-scaled, and it gates chores rather than a milking collect.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Housing and space: poults need a heated brooder then a grow-out pen or range shelter; waterfowl need water access plus a dry, predator-safe night enclosure; game birds need flight pens with cover and netting.
- Feed and water: feeders and waterers sized per bird; waterfowl water must be drainable and refreshed; winter water needs heat or daily hauling.
- Health and husbandry: brooder temperature checks, dry litter, catching without wing damage, and clean processing between batches.
- Labour and manure: daily watering and mortality pickup, periodic litter turns, seasonal catching and load-out crews; litter remains a saleable manure source under the existing manure rules.

## Implementation proposal

1. Data-only stage:
   - `catalog/data/equipment.json`: add `specialist` rows for `poultry_brooder_kit`, `turkey_range_shelter`, `poultry_water_line`, `waterfowl_pond_and_pump`, `poultry_catching_crate`, `gamebird_flight_pen`, `poultry_processing_set` and `poultry_net_and_catch_poles`. Until new capabilities exist they carry existing enum values (`construct` for fixed gear, `haul` for crates), `crop_scope: []`, `mount: self_propelled`, `tier: T1` and `estimate`/`low` provenance.
   - `catalog/data/animals/animals.json`: turkey, duck, goose, quail and pheasant facility rows where the species docs need a CFO/AU record; the flight pen may be a `pen` housing facility rather than a machine.
   - No new products or chains: meat, egg and live-bird products belong to the species documents.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `tend_poultry`, `water_poultry`, `catch_poultry` and `process_poultry`; keep `transport_machine` and `haul` for live haul.
   - `engine/species-husbandry.ts`: chores read installed equipment to scale cost or capacity, e.g. a waterer line sets how many birds one watering chore covers. `engine/poultry.ts`: catching consumes crate capacity and a processing set bounds birds per day.
   - Tool surface: `buy_machine`, `create_housing`, `perform_species_chore`, `get_species_status`, `manage_livestock`; no new tool family required.
   - Work-order operations: catching and live haul reuse `haul`; a queued `catch_poultry` or `process_poultry` order is only needed if these become scheduled rather than direct phase actions.
3. Calibration stage: birds per waterer, birds per crate, processing birds per hour, and capital cost per bird against Iowa poultry budgets.

Existing runs stay byte-identical because none of these rows are in the starting fleet and no default herd references them.

## Equipment and facilities

All capacities and prices are `estimate` and need dealer and extension input.

- Brooder kit: hover or heat lamps, feeders and waterers, roughly 500 poults per kit; tens to low hundreds of dollars per element.
- Turkey range shelter: movable shelter with feeders, roughly 150-300 birds; hundreds each. Poultry water line: nipple or bell waterers with a small tank, roughly 250 birds; low hundreds.
- Waterfowl pond and pump: lined pond or trough with drain and pump, roughly 100-200 birds; low hundreds to low thousands installed.
- Catching crate and panels: roughly 20 turkeys or 60 chickens per crate; low hundreds. Game-bird flight pen: netting, cover, perches and a catch corner, roughly 300-500 birds; low thousands, plus net repair as a recurring cost.
- Processing set: cones, scalder, plucker and table, roughly 100-300 birds per day; low thousands.
- Buildings: reuse the existing barn for winter housing and the cooler pattern for processed meat; no new structure kind is proposed.

## Markets and buyers

Equipment comes from farm-supply dealers, poultry catalogs and used auctions; leasing is rare. The enterprises it serves sell to turkey integrators and processors, hatcheries, hunting preserves, farmers markets, restaurants and freezer trade. Perishability and holiday demand are handled by the species documents.

## Economics

Provisional only (`estimate`): capital per bird falls sharply with flock size, and labour binds before machinery on small flocks. A calibration pass must prove (a) brooder and waterer capacity plausibly match the species bird counts, (b) cost per bird for a commercial turkey barn sits within a plausible band of an Iowa grow-out budget, and (c) no flock can buy one waterer and water unlimited birds. Every number here is uncalibrated.

## Data requests (external sources needed)

- ISU Extension poultry enterprise budgets and small-flock publications.
- USDA NASS Iowa turkey inventory and production series.
- Dealer and catalog prices for brooders, waterers, flight pens, crates, scalder/plucker sets and netting.
- Hatchery equipment catalogs and poult prices.
- Iowa DNR game-bird preserve rules and IDALS poultry premises rules.
- Custom-exempt and inspected on-farm processing capacity.

Each missing item blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing:

- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[livestock#Poultry lifecycle and hatchery]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections and add a poultry equipment note to the operations catalog. Do not add it to lat.md before implementation.

## Risks and open questions

- HPAI and other reportable disease make shared equipment a biosecurity risk; a crate shared between farms must not be free capacity.
- Flight pens and netting are predator and weather exposed; a storm should be able to fail them.
- Small-flock economics are hobby-adjacent, so equipment must not turn a four-bird flock into a profitable enterprise.
- Gameability: capacity per waterer must be enforced per bird, not per row.

1. Should waterers and brooders be machines, or housing attributes with a build cost?
2. Does the flight pen belong in `equipment.json` or in `STRUCTURE_BUILD_SPECS`?
3. Is live haul a `haul` order on the existing truck, or a separate trailer?
4. Should processing be a direct chore or a queued order with a certified operator?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A flock cannot water more birds than its installed waterer capacity through a tool argument.
- A processing set cannot process more birds per day than its capacity.
- A storm can damage a flight pen and the repair path restores it.
- Brooder check and litter costs change when the brooder kit is installed and stay unchanged when it is absent.
