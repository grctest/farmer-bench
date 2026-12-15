# Trout RAS and raceway equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [farmed-trout.md](../animals/farmed-trout.md).

## Why Iowa

Iowa trout culture depends on cold, oxygen-rich water, whether from a spring-fed raceway in the northeast Driftless Area or a deep well on a Central Iowa farm. The equipment is the enterprise: pumps, oxygen, biofilters, chillers and backup power keep the fish alive, and a single failure can kill a raceway overnight. Iowa farms already own wells, generators and irrigation hardware, so this extends existing machinery and infrastructure rather than inventing an alien system.

What the benchmark cannot test today: life-support equipment whose failure is an animal-loss event, a machine that must run every night, and a facility whose power demand is continuous rather than seasonal.

## Fit with the current system

- Reuses `specialist` kind and `construct` operation in `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, machine wear (`[[machinery-labor#Machinery wear]]`), acquisition (`[[machinery-labor#Acquisition and auctions]]`) and work orders (`[[scheduler#Work orders]]`).
- Reuses power and generator seams (`engine/power-system.ts#powerAvailable`, `#reportGridOutage`, `#advancePowerNight`, `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`), well and water-right gates (`engine/water-rights.ts`), and waste handling (`engine/waste-system.ts`).
- Genuinely new: a life-support equipment class whose nightly operation is mandatory while fish are stocked, oxygen as a consumable, a chiller energy load, and a grader throughput bound.
- Closest existing analogue: the irrigation pivot and pump plus the pond aerator. Not a relabel: a pivot runs seasonally on a field schedule, while a raceway's pump and oxygen run continuously and their failure is a mass mortality event, not a yield loss.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Water and climate: cold groundwater, continuous flow, and a temperature band suitable for trout; a chiller is needed when the source warms.
- Oxygen: dissolved oxygen must stay above a stress threshold; oxygen injection supplements aeration at high biomass.
- Waste: settleable solids and ammonia are removed by settling and a biofilter; effluent is regulated.
- Calendar: continuous operation, with fallowing and cleaning between batches.
- Labour: daily checks, filter cleaning, grading and mortality removal.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`): rows `raceway_tank`, `ras_biofilter`, `oxygen_injector`, `water_chiller`, `fish_grader`, `backup_generator`, `oxygen_alarm`, `fish_feed_system`, `uv_sterilizer` and `solids_settler`; all `specialist`, `mount: self_propelled`, `tier: T1`, `crop_scope: []`, provenance `estimate`/`low`. No product ids here; trout products belong to the animal document.
2. Mechanics stage: `catalog/equipment.ts#EQUIPMENT_OPERATIONS` gains `pump_water`, `oxygenate`, `chill_water`, `grade_fish` and `run_backup_power`; `engine/power-system.ts` gains a life-support load that cannot be shed without a mortality clock, with the generator as the only protection; `engine/animal-enterprises.ts` reads installed equipment for raceway oxygen and temperature. Tool surface: `buy_machine`, `create_operation_work_order` and the `manage_trout` actions from the animal document.
3. Calibration stage: capital cost, kWh, oxygen per kg feed, grader throughput and payback against Iowa trout references.

Existing runs stay byte-identical because no starting fleet references these rows and no opening farm has a raceway.

## Equipment and facilities

All capacities and prices are `estimate`.

- Raceway tanks: linear feet or cubic metres of water, one or more per facility; tens of thousands installed.
- Biofilter: media volume sized to feed load; thousands to tens of thousands.
- Oxygen injector and alarm: per raceway; thousands plus a consumable oxygen cost.
- Chiller: continuous kW load; tens of thousands.
- Fish grader: hundreds to low thousands of fish per hour; thousands.
- Backup generator and automatic transfer: kW sized to pump, oxygen and chiller; thousands, plus fuel.
- Feed system, UV sterilizer and solids settler: thousands each.

## Markets and buyers

Equipment comes from aquaculture suppliers, farm auctions and used dealers; generators and pumps overlap with ordinary farm supply. The enterprise sells live trout for stocking, fresh trout to restaurants and processors, and fee-fishing access. Cold chain and processor slots decide whether the facility needs a grading line or just a live-haul tank.

## Economics

Provisional only (`estimate`): raceway capital, oxygen cost, kWh per kg, generator fuel and grader throughput. A calibration pass must prove a raceway's oxygen, energy, feed and depreciation are covered by a plausible trout price, that the backup generator is worth its cost in avoided kill, and that no equipment combination yields free fish.

## Data requests (external sources needed)

- RAS vendor quotes for raceways, biofilters, oxygen and chillers.
- Oxygen consumption per kg of feed and energy per kg of fish.
- Generator sizing and fuel use for a life-support load.
- USDA NASS aquaculture census capital and expense data for Iowa.
- Trout processing and live-haul equipment costs.
- Waste-settling and discharge permit requirements.

Each missing number blocks a calibration claim and keeps the rows provisional.

## lat.md call-outs

Existing:

- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[machinery-labor#Equipment cross-cutting behavior]]`
- `[[machinery-labor#Automation and energy entities]]`
- `[[land-water#Farm utilities]]`
- `[[land-water#Water rights]]`
- `[[environmental-systems#Waste handling]]`
- `[[catalog#Catalog bundle]]`
- `[[scheduler#Work orders]]`

When implemented, update the operations catalog and the power/utilities section with a life-support note. Do not edit lat.md before implementation.

## Risks and open questions

- Oxygen or power failure is fatal and fast; the alarm and generator must be real, not decorative.
- Equipment cost can exceed the value of the fish; the economics are thin.
- Chiller energy in summer can dominate the budget.
- Effluent regulation can cap facility size.
- Used equipment is cheap but unreliable.

1. Is backup power a machine row or an existing infrastructure asset?
2. Is oxygen a consumable product or an electricity-like utility?
3. Is the chiller part of the facility or a separate machine?
4. How is a life-support failure priced: mortality, repair, or both?

## Acceptance ideas

- Adding these rows leaves every existing opening and golden run byte-identical.
- A stocked raceway with no oxygen equipment cannot be operated.
- Fuel exhaustion in a grid outage pauses life support and raises an alert before mortality posts.
- Chiller and pump energy post to utilities each night and scale with biomass.
- The grader never processes more fish than its throughput through a tool argument.
