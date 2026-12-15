# Farmed trout (animal)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [trout-ras-equipment.md](../equipment/trout-ras-equipment.md).

## Why Iowa

Iowa has cold-water fish culture. The classic Iowa trout country is the spring-fed valleys of the northeast Driftless Area, where Iowa DNR hatcheries and private operations raise rainbow trout in raceways fed by cold groundwater. Cold water can also be developed from a deep well on a Central Iowa farm, and warm-water pond aquaculture already exists in the benchmark, so a cold-water facility is a natural extension rather than a new fantasy.

The sector is small, and this document is P3, but it is a genuinely different animal enterprise: fish held at high density in flowing water, dependent on continuous oxygen and power, with a waste discharge and a processor market. Trout are also stocked into ponds and sold to fee-fishing operations, so the enterprise touches the existing pond and market paths.

What the benchmark cannot test today: a continuous life-support facility where a power or oxygen failure kills the stock in hours, a cold-water animal whose growth depends on temperature and dissolved oxygen, a waste stream with a settleable solids and phosphorus load, and a fish sold to a processor rather than a pond buyer.

## Fit with the current system

- Reuses pond aquaculture state and helpers in `engine/animal-enterprises.ts` (`AquacultureState`, `FishPondState`, `pondOxygenPct`, `pondDiseasePressure`, `advanceAquacultureNight`, `harvestFishPond`, `sellFish`, `fishGrade`, `fishProvisionalPrice`, `fishLotConsumptionBlock`), documented in `[[livestock-systems#Routine procedures]]`.
- Reuses water rights and well capacity (`engine/water-rights.ts#wellCapacityMm`, `#checkIrrigationFeasibility`, `#fieldWaterSetbackCheck`), power and generator infrastructure (`engine/power-system.ts#powerAvailable`, `#reportGridOutage`, `#advancePowerNight`), waste handling (`engine/waste-system.ts`), and the fish price authority (`[[marketing-channels#Fish price catalog authority]]`).
- Genuinely new: a raceway or RAS facility with water temperature, dissolved oxygen, ammonia, flow and biofilter condition; cold-water growth; continuous batch harvest; a backup-power dependency; and a dressed-weight processor outlet.
- Closest existing analogue: the warm-water fish pond. Not a relabel: a trout facility is cold, flowing and continuously stocked, its oxygen is engineered rather than weather-driven, and its failure mode is a mass kill in one night without power.

## Agronomy or husbandry requirements

Animals:

- Housing and space: indoor or covered raceways and tanks, sized in cubic metres or linear feet, with stocking density in kg per cubic metre bounded by flow and oxygen; settling zones and a biofilter are part of the building.
- Feed and water: cold groundwater, typically in the cool range that suits trout (exact band `estimate`), with high dissolved oxygen and continuous exchange. A complete trout ration, fed to satiation and adjusted for temperature; feed conversion and oxygen demand both scale with feed.
- Breeding: fingerlings from a hatchery, or an on-farm hatchery with egg trays and early rearing. Most Iowa farms buy fingerlings; the benchmark should start with purchased fingerlings and leave a hatchery as an option.
- Health and husbandry: furunculosis, columnaris, whirling disease and parasite loads; oxygen and handling stress; vaccination and fallowing. Fish-movement and reportable-disease rules mirror the livestock gates already modelled.
- Labour: daily feeding, oxygen and temperature checks, mortality removal, grading, and cleaning screens and biofilter media.
- Manure and bedding: fish waste is settleable solids and dissolved ammonia/nitrogen, discharged as effluent; a facility needs a settling system and a discharge permit, and the phosphorus load is a real cost.

## Implementation proposal

1. Data-only stage: `trout` and `trout-fingerling` product rows in `catalog/data/products/livestock.json`, a trout feed ration in `catalog/data/products/feed.json`, a trout market entry, and a trout price row beside `fish-cents-per-lb` in `catalog/provisional.ts#PROVISIONAL_REGISTER`. No engine change.
2. Mechanics stage: extend `engine/animal-enterprises.ts` `AquacultureState` with a `raceways` collection, or add `engine/trout-facility.ts` with `TroutRacewayState` (`temperatureC`, `oxygenPct`, `ammoniaPpm`, `flowLpm`, `biofilterConditionPct`, `biomassKg`, `batchAge`, `powerRequired`) and `buildRaceway`, `stockTrout`, `advanceTroutNight`, `harvestTrout`, `sellTrout`. Oxygen falls with biomass and temperature and is restored by aeration and oxygen injection; ammonia rises with feed and falls with biofilter condition; temperature follows the water source and a chiller. A grid outage with no generator pauses flow and oxygen and starts a kill clock. Well water counts against the field's water right. Effluent settles solids and posts waste costs. The `manage_trout` tool covers build, stock, feed, oxygenate, grade, harvest and sell. Invariants: stocking never exceeds the density bound, oxygen and temperature stay bounded, and a dead batch cannot be sold.
3. Calibration stage: growth, feed conversion, mortality, oxygen demand, energy and price bands against Iowa trout references.

Existing runs stay byte-identical: no opening farm has raceways, and the state key is absent from old saves.

## Equipment and facilities

- Existing that fits: a well and pump, a generator infrastructure asset, and the pond harvest and sale tools.
- Needed: raceway tanks, a biofilter, oxygen injection, a chiller, a grader, backup power and alarms, and a feed system.

Details and planned catalog rows: [trout-ras-equipment.md](../equipment/trout-ras-equipment.md).

## Markets and buyers

- Live fish for pond stocking and fee-fishing operations.
- Restaurants, specialty grocers and fish markets for fresh trout.
- Processors and smokehouses for dressed and smoked fish.
- The Iowa DNR and conservation groups for stocking programs, subject to movement rules.

Grading is by size and condition, and cold chain is short. A processor outlet pays by dressed weight, so a live-haul sale and a processed sale are different economics.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Fingerling cost | no anchor | `estimate` | Per fish |
| Feed conversion | no anchor | `estimate` | kg feed per kg gain |
| Market weight | no anchor | `estimate` | By outlet |
| Price per lb | no anchor | `estimate` | Trout needs its own row |
| Mortality | no anchor | `estimate` | Disease and oxygen |
| Energy per kg | no anchor | `estimate` | Oxygen, pumping, chilling |

The existing `fish-cents-per-lb` row prices warm-water pond fish and must not be reused for trout. A calibration pass must prove the facility covers feed, oxygen, energy, fingerlings and depreciation at a plausible price, and that a power failure is a real loss, not a free reset.

## Data requests (external sources needed)

- USDA NASS aquaculture census for Iowa trout production and sales.
- Iowa DNR hatchery and stocking data, and fish-movement rules.
- Iowa DNR wastewater discharge permit terms for aquaculture effluent.
- RAS vendor data for oxygen consumption, flow and energy per kg of fish.
- Trout feed prices and conversion ratios.
- Processor and restaurant price series for trout in Iowa and the upper Midwest.
- ISU Extension aquaculture guidance, if published.

Each missing number blocks a calibration claim and keeps the enterprise `estimate`/low.

## lat.md call-outs

Existing:

- `[[livestock-systems#Routine procedures]]`
- `[[marketing-channels#Fish price catalog authority]]`
- `[[land-water#Water rights]]`
- `[[land-water#Farm utilities]]`
- `[[environmental-systems#Waste handling]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Cold-water fish facility" subsection under routine procedures in `lat.md/livestock-systems.md`, and a trout price note under the fish price authority. Do not add it to lat.md before implementation.

## Risks and open questions

- A power or oxygen failure can kill an entire raceway in one night; the benchmark must price that, not hide it.
- Effluent and phosphorus discharge are regulated and can limit scale.
- Trout disease and movement rules can shut a facility.
- RAS economics are notoriously easy to overstate; the model must not make trout a risk-free arbitrage.
- Market depth for fresh trout in Iowa is thin outside restaurants and stocking.

1. Is trout a herd id in `ANIMAL_IDS`, or a facility state beside `AquacultureState`?
2. Is the primary outlet food fish, fee-fishing, or pond stocking?
3. Is the water source a cold well or a spring, and how does that interact with water rights?
4. Is processing (dressing, smoking) in scope for the first slice?

## Acceptance ideas

- Adding trout rows leaves every existing opening and golden run byte-identical.
- A raceway cannot be stocked above its density bound through a tool argument.
- A grid outage without a fueled generator raises an oxygen alert and posts mortality; the same outage with a working generator does not.
- Water drawn by the facility is capped by the field's water right.
- Effluent settlement posts a waste cost and cannot be skipped.
- A harvested trout lot carries a grade and a cold-chain requirement before it can be sold.
