# Herb and microgreen equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable-equipment.md](./vegetable-equipment.md).

## Why Iowa

Iowa has a growing year-round herb and microgreen sector: small growers in high tunnels, greenhouses and converted buildings supplying farmers markets, CSAs, restaurants, grocery co-ops and food hubs around Des Moines and other metros. The product is a highly perishable fresh cut, so the equipment that defines the enterprise is not a field implement but a propagation and wash-pack line: trays, germination racks, lights, a seeder, a rinse and spin dryer, sharp knives and a walk-in cooler. Iowa's cold winters make indoor production the normal model, which is exactly the kind of small, capital-light, labor-heavy enterprise the benchmark does not yet model.

What the benchmark cannot test today: a tray-based indoor crop, harvest-to-cooler timing measured in hours, and a wash line that is a food-safety step rather than a decoration.

## Fit with the current system

- Reuses: `specialist` kind and `harvest`/`construct` operations in `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, machine wear (`[[machinery-labor#Machinery wear]]`), acquisition (`[[machinery-labor#Acquisition and auctions]]`) and work orders (`[[scheduler#Work orders]]`).
- Reuses: greenhouse climate and IPM (`engine/greenhouse-climate.ts`, `[[crops#Greenhouse climate and IPM]]`), protected structures (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`).
- Reuses: postharvest lines (`engine/postharvest.ts#POSTHARVEST_LINES`), cooler capacity (`[[flowers#Cooler capacity and enterprise budget]]`) and food-safety gates (`[[compliance-trade#Food safety]]`).
- Genuinely new: tray-based production with a per-tray harvest weight, a wash/spin step with a microbial-risk gate, and a light-hours energy model for indoor racks.
- Closest existing analogue: the flower cutter plus the wash/pack line. Not a relabel: the product is a fresh cut green with a days-long shelf life, grown on racks under lights, and sold by the ounce to chefs and grocers.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Production: shallow trays of media or hydroponic pads, seeded densely, germinated warm and grown under 12-16 hours of light at controlled temperature and humidity.
- Calendar: succession seeding every week, harvest 10-25 days after seeding depending on variety, year-round indoors, slower in a cold greenhouse.
- Water and nutrients: bottom watering or misting, mild nutrient solution for hydroponic pads, and sanitation between crops.
- Pests and disease: damping-off, mold at high humidity, fungus gnats, and tray contamination; sanitation and airflow replace field rotation.
- Harvest: cut with a sharp knife, rinsed, spun dry, weighed, packed and cooled fast; the wash water is a food-safety control point.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`):
   - Rows: `microgreen_tray_rack`, `grow_light_bank`, `vacuum_seeder`, `tray_washer`, `salad_spinner`, `harvest_knife_set` and `walk_in_cooler_micro`.
   - All `specialist`, `mount: self_propelled`, `tier: T1`, `crop_scope: []`, provenance `estimate`/`low`.
   - No new products here: herb and microgreen ids belong to a crop document.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `seed_trays`, `harvest_greens`, `wash_greens` and `cool_greens`.
   - `engine/greenhouse-climate.ts`: light-hours energy and humidity-driven mold pressure per rack.
   - `engine/postharvest.ts`: a wash line with a microbial-risk gate and a spin-dry step that sets shelf life; `[[compliance-trade#Food safety]]` governs the wash water.
   - Tool surface: `buy_machine`, `create_operation_work_order`, `store_produce`, `market_sell`.
3. Calibration stage: ounces per tray, days to harvest by variety, kWh per rack, wash throughput and shelf life against Iowa market-garden and extension references.

Existing runs stay byte-identical because no starting fleet or field references these rows.

## Equipment and facilities

All capacities and prices are `estimate`.

- Tray rack with lights: dozens of trays per rack, low thousands.
- Vacuum seeder: hundreds of trays per hour, thousands.
- Tray washer and salad spinner: small batches, hundreds to low thousands.
- Knife set and cutting boards: tens to hundreds.
- Walk-in cooler: sized in crates, thousands.

## Markets and buyers

Equipment comes from greenhouse and hydroponic suppliers, restaurant-supply catalogs and used market-garden auctions. The enterprise it serves sells microgreens and culinary herbs to chefs, farmers markets, CSAs, grocery co-ops and food hubs. The product is sold by the ounce or pound, is highly perishable, and chef demand is concentrated in the metro restaurant market.

## Economics

Provisional only (`estimate`): microgreens carry a high price per pound but a high seed cost, and trays per week bound revenue. A calibration pass must prove a rack-and-cooler setup covers seed, energy and labour at a plausible scale, that a missed cooler window spoils a lot, and that no grower earns a risk-free premium by stacking trays without light or space.

## Data requests (external sources needed)

- ISU Extension or market-garden budgets for microgreens and culinary herbs.
- Seed cost per tray and yield per tray from a seed supplier or grower.
- kWh per rack from a lighting dealer.
- Chef and grocery wholesale price ranges in Iowa.
- Wash-water and sanitation standards under FSMA Produce Safety Rule and Iowa rules.

Each missing number blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing: `[[catalog#Catalog bundle]]`, `[[catalog-domains#Operations catalogs]]`,
`[[machinery-labor#Machinery wear]]`, `[[machinery-labor#Acquisition and auctions]]`,
`[[machinery-labor#Equipment cross-cutting behavior]]`, `[[scheduler#Work orders]]`,
`[[crops#Greenhouse climate and IPM]]`,
`[[crop-operations#Specialty post-harvest and protected cultivation]]`,
`[[flowers#Cooler capacity and enterprise budget]]`, `[[compliance-trade#Food safety]]`,
`[[marketing-channels#Direct channels]]`, `[[tool-catalog#Machinery and labor]]`.

When implemented, update the operations catalog and the protected-cultivation section with a tray-production note. Do not edit lat.md before implementation.

## Risks and open questions

- Microgreen demand is metro-restaurant driven and thin outside Des Moines.
- Mold and food-safety failures can ruin a lot and a reputation in one week; the wash step must be enforced, not cosmetic.
- Energy for lights and cooling can eat the margin in a cold Iowa winter.
- Seed cost is a large share of revenue, so seed sourcing and waste matter.

1. Are trays a machine, a structure, or a capacity on a protected structure?
2. Is light energy a per-rack constant or weather-driven?
3. Does the wash step grade the lot or gate it?
4. Should herbs and microgreens share this equipment or split into two families?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A rack cannot hold more trays than its shelves through a tool argument.
- Greens that skip the wash or cooler step lose shelf life and grade, and the loss is priced.
- Mold pressure rises with humidity and is reduced by airflow, within published bands.
- Energy cost per tray stays within its calibrated range across a winter seed sweep.
