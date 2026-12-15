# Dairy-goat equipment (equipment)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [dairy-goats.md](../animals/dairy-goats.md), [small-ruminant-and-bison-handling-equipment.md](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md).

## Why Iowa

Iowa's dairy-goat sector is a small-farm enterprise: two- to six-dozen-doe milking herds, farmstead creameries and Grade A or Grade B dairies selling fluid milk, chevre, feta, yogurt and soap, concentrated around the Des Moines metro and eastern Iowa. The capital that defines it is not a field machine: a small milking parlor, a goat-sized bulk tank, a cheese room with a vat, press and aging space, kidding pens and a hoof stand.

What the benchmark cannot test today: milking a doe-sized herd twice a day, a tank measured in hundreds of litres rather than the cow dairy's single 2000 L constant (`engine/dairy-operations.ts#BULK_TANK_CAPACITY_L`), cheese making as a capacity-constrained batch process, and seasonal kidding pens that fill in spring and empty into the milking string.

## Fit with the current system

- Reuses: the existing `milking_parlor` (6 stalls) and `bulk_tank` (2000 L) `specialist` rows in `catalog/data/equipment.json` as the cow-scale analogue, and the dairy daily mechanics in `engine/dairy-operations.ts` (`dailyMilkKg`, `dairyTankTick`, `bulkTankOccupancyLitres`) with `[[livestock#Dairy and processing]]`.
- Reuses the cheese line `PROCESSING_LINES.cheese` in `engine/value-added-processing.ts` (`buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`) as the vat, press and aging mechanics.
- Reuses the `construct` capability and `specialist` kind, `skid_loader` for bedding and manure, `utility_tractor_75`, `grain_truck_25t` for haul, the cooler pattern in `[[flowers#Cooler capacity and enterprise budget]]`, and work orders `[[scheduler#Work orders]]`.
- Reuses the `set_milking` automation rule and `[[machinery-labor#Automation and energy entities]]` for the milking clock.
- Genuinely new: goat-scale parlor and tank rows, a pasteurizer, cheese vat, press, aging rack, kidding-pen fixtures and a hoof stand; capacities in does, litres and cheese kilograms rather than cows and hectares; per-machine tank capacity instead of one global constant.
- Closest existing analogue: the cow milking parlor plus bulk tank, and the TMR mixer. Not a relabel: goat throughput is dozens of does, the tank is hundreds of litres, cheese is made on farm, and kidding is seasonal.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Housing and space: doe pens with bedding, a milking holding area, individual kidding pens, an isolation pen, and a cheese room separated from the barn.
- Feed and water: hay feeders, mineral feeders and grain on the milking stand; water in every pen.
- Health and husbandry: twice-daily milking with teat hygiene, milk SCC sampling, hoof trimming on a stand, disbudding, and CAE and scrapie control.
- Labour: milking and cleanup twice a day, cheese make days, a spring kidding watch, and pasture moves.
- Manure and bedding: deep bedding from the pens; reuse the skid loader and the existing manure rules.

## Implementation proposal

1. Data-only stage:
   - `catalog/data/equipment.json`: add `specialist` rows `goat_milking_parlor` (a few stalls), `goat_bulk_tank` with `milk_capacity_l`, `milk_pasteurizer`, `cheese_vat`, `cheese_press`, `cheese_aging_rack`, `hoof_stand` and `kidding_pen`. Until new capabilities exist they carry `construct`, `mount: self_propelled`, `tier: T1`, `crop_scope: []` and `estimate`/`low` provenance.
   - No new products or chains: milk, cheese and kid products belong to the species document.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `milk_goats` and `make_cheese`, or route milking through the existing dairy collect and cheese through the processing line.
   - `engine/dairy-operations.ts`: read the bound tank's `milk_capacity_l` instead of only the published `BULK_TANK_CAPACITY_L`, so a goat tank and a cow tank coexist. The cow default stays 2000 L.
   - `engine/value-added-processing.ts`: vat capacity bounds batch size and the aging rack bounds inventory.
   - Tool surface: `buy_machine`, `collect_milk`, `process_value_added`, `get_machine_status`, `manage_livestock`; no new tool family.
   - Work-order operations: a daily milking order bound to parlor plus operator, and a cheese-make order per batch.
3. Calibration stage: milk per doe, tank litres per doe, parlor stalls per hour, cheese yield and aging days against Iowa references.

Existing runs stay byte-identical because none of these rows are in the starting fleet, the cow dairy keeps its 2000 L default, and no default herd or chain references a goat row.

## Equipment and facilities

All capacities and prices are `estimate` and need dealer and extension input.

- Goat parlor: a few stalls with bucket or pipeline milking, sized for dozens of does per milking; far below the cow parlor's capital.
- Goat bulk tank: hundreds of litres, chilled; the cow `bulk_tank` stays 2000 L.
- Cheese room: pasteurizer, vat, press, molds, brine and an aging rack in a temperature- and humidity-controlled space; walk-in cooler.
- Kidding and handling: pens, disbudding box, hoof stand and scale.
- Reuse `skid_loader` for bedding and the truck for haul; no new barn structure kind is proposed.

## Markets and buyers

Equipment comes from dairy-equipment dealers, cheese-making suppliers and used auctions; leasing is rare. The enterprise it serves sells Grade A milk, farmstead cheese, yogurt and soap at farmers markets, co-ops, restaurants and CSAs. Perishability and licensing are handled by the species document.

## Economics

Provisional only (`estimate`): parlor and tank capital, cheese-room capital, per-doe equipment cost and payback. The existing cow rows anchor the order of magnitude, and their prices are themselves `estimate`/low in the catalog. Calibration must show a small herd covers capital, feed and licensing without one premium outlet, and must prove a goat tank cannot be used as a free cow tank.

## Data requests (external sources needed)

- IDALS dairy licensing equipment requirements for Grade A and Grade B, and for on-farm processing.
- ISU Extension dairy-goat enterprise budget and equipment lists.
- USDA NASS Iowa goat milk production and value.
- Dealer prices for goat parlors, tanks, pasteurizers, vats and presses.
- Cheese yield and aging data for goat milk.
- Breed association and vet guidance on kidding pens and hoof care.

Each missing number blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing:

- `[[livestock#Dairy and processing]]`
- `[[machinery-labor#Equipment cross-cutting behavior]]`
- `[[machinery-labor#Automation and energy entities]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[catalog#Catalog bundle]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections and add a goat-dairy note to the dairy section. Do not add it to lat.md before implementation.

## Risks and open questions

- The goat-milk market is thin; one buyer can dominate the enterprise.
- Licensing can make the cheese room the whole business.
- Cheese aging is inventory the shelf-life model treats as spoilage unless an aging state is added.
- Welfare and mastitis must cost real money, and gameability must not let tank capacity be bypassed by a tool argument.

1. Is milking a work order, a direct chore, or the existing dairy collect?
2. Does cheese aging need its own state, or is it a long shelf life?
3. Should kidding pens be machines or housing facilities?
4. Are Grade A and Grade B two licences, or one licence with inspections?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A goat tank enforces its own litres and a cow tank keeps 2000 L.
- A cheese batch cannot exceed vat capacity or aging-rack space.
- Parlor wear gates the milking collect, and a repair pauses and resumes the order.
- A spring kidding flush without tank or cheese capacity produces a priced dump, not a hidden loss.
