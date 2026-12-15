# Mushroom equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [mushrooms.md](../crops/mushrooms.md).

## Why Iowa

Iowa's mushroom sector is small commercial specialty production: oyster mushrooms indoors in repurposed buildings, shiitake on inoculated logs at the woodland edge, and a few growers selling to farmers markets, restaurants, CSAs and food co-ops. It is not a field crop, so the capital is environmental control and cold chain rather than tractors.

What the benchmark cannot test today: substrate pasteurisation, humidity and fresh-air control in a fruiting room, log inoculation and incubation, multi-flush harvest, and a short cold chain from room to buyer.

## Fit with the current system

- Reuses: `skid_loader` with forks for substrate and crates, `grain_truck_25t` for deliveries, the protected-structure seam (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#buildProtectedStructure`) and greenhouse climate (`engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`) with `[[crops#Greenhouse climate and IPM]]`.
- Reuses postharvest and cold storage (`engine/postharvest.ts#POSTHARVEST_LINES`) with `[[flowers#Quality, storage, and postharvest]]` and `[[flowers#Cooler capacity and enterprise budget]]`, plus `[[machinery-labor#Automation and energy entities]]` for fans, chillers and humidifiers.
- Genuinely new: fruiting racks, a substrate pasteuriser, humidity control, a log inoculator and a cold room; contamination-driven capacity rather than acreage.
- Closest existing analogue: the greenhouse climate seam and flower cooler. Not a relabel: mushrooms need no light, yield depends on substrate sterility and humidity, and harvest is repeated flushes from a room.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Environment: fruiting rooms held at species-specific temperature, humidity and fresh air; contamination is the main failure.
- Substrate: mixed, hydrated, pasteurised and cooled before spawning; a bad batch wastes the whole room.
- Logs: drilled, inoculated, waxed and rested for months before fruiting.
- Harvest: multiple flushes, picked by hand, graded by species and cap size.
- Cold chain: rapid cooling and short shelf life; drying is the alternative when sales lag.

## Implementation proposal

1. Data-only stage:
   - `catalog/data/equipment.json`: add `specialist` rows `fruiting_room_racks`, `substrate_pasteurizer`, `humidity_controller`, `log_inoculator` and `cold_room`. They carry `construct` until new capabilities exist, `mount: self_propelled`, `tier: T1`, `crop_scope` for the mushroom ids and `estimate`/`low` provenance.
   - The protected-structure catalog gains a fruiting room and a substrate room with capacity in racks.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `pasteurize_substrate`, `inoculate_logs`, `fruit_room` and `cold_store`; or keep the room as a protected structure and the pasteuriser as a machine.
   - `engine/protected-cultivation.ts` and `engine/greenhouse-climate.ts`: a light-off room profile with humidity and contamination from cleanliness state.
   - Tool surface: `buy_machine`, `create_protected_structure`, `set_greenhouse_climate`, `process_harvest_lot`, `store_produce`; no new tool family.
   - Work-order operations: pasteurise a substrate batch, inoculate logs, and a per-flush harvest.
3. Calibration stage: substrate batches per room, contamination rate, flush yield and cold-room days against Iowa grower references.

Existing runs stay byte-identical because none of these rows are installed at opening and no default structure uses the mushroom profile.

## Equipment and facilities

All capacities and prices are `estimate` and need grower and dealer input.

- Fruiting room: insulated room with racks, lights-out, fans, a humidifier and a chiller; hundreds of square feet of racks per room.
- Substrate pasteuriser: steam or hot-water batch tank sized in cubic yards per day.
- Humidity controller: sensors, humidifier and exhaust; redundancy matters because a failure can ruin a flush.
- Log inoculator: drill, spawn injector and waxer; hundreds of logs per day by hand.
- Cold room: a small walk-in cooler sized in crates; the flower cooler pattern fits.
- Reuse `skid_loader` and the truck; no new barn kind is proposed beyond the protected structure.

## Markets and buyers

Equipment comes from agricultural and food-processing suppliers, used restaurant and cold-storage equipment, and auctions. The enterprise it serves sells to Iowa restaurants, farmers markets, CSAs, co-ops, distributors and food hubs, with drying as the shelf-life fallback. Fresh mushrooms are highly perishable, so the cold room is the buyer-facing asset.

## Economics

Provisional only (`estimate`): capital per room, substrate cost per pound of mushrooms, energy for cooling and humidification, and the value of an avoided contamination event. Calibration must show that a small room covers energy, substrate and labour at Iowa prices, and that a contaminated batch is a real loss rather than a free restart.

## Data requests (external sources needed)

- ISU Extension specialty-mushroom publications and enterprise budgets.
- USDA NASS Iowa mushroom or specialty-crop data where it exists.
- Dealer prices for fruiting racks, pasteurisers, humidifiers, inoculators and cold rooms.
- Energy use per room, contamination rates and flush yields.
- Food-safety and sell-by rules for fresh mushrooms in Iowa.

Each missing item blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing:

- `[[crops#Greenhouse climate and IPM]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[machinery-labor#Automation and energy entities]]`
- `[[machinery-labor#Machinery wear]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[catalog#Catalog bundle]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections and add a mushroom equipment note to the operations catalog. Do not add it to lat.md before implementation.

## Risks and open questions

- Contamination can wipe a room; the model must make it costly, not random free money.
- Energy for cooling and humidity is easy to underprice.
- Cold-room capacity is gameable if it is not a hard gate.
- The sector is small; over-weighting it would be invalid.
- Log-grown and indoor production may need different equipment sets.

1. Is the fruiting room a machine, a structure, or a protected-structure profile?
2. Does contamination come from the climate state or from a batch roll?
3. Are logs an inventory lot or a perennial block?
4. How much of the cold chain belongs here versus the enterprise document?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A room cannot fruit more racks than it holds.
- A pasteuriser cannot process more substrate than its batch size.
- A failed humidity control raises contamination and lowers yield.
- Cold-room capacity bounds produce through a tool argument.
