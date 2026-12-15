# Maple equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [maple-syrup.md](../crops/maple-syrup.md).

## Why Iowa

Iowa has working sugarhouses, concentrated in the wooded northeast where sugar maple is common, plus smaller farms elsewhere with a few dozen to a few thousand taps. It is the western edge of the range, but it is genuine Iowa farming: sap is collected in late winter, boiled down in a fuel-heavy sugarhouse, then sold as syrup in bulk or retail.

What the benchmark cannot test today: a freeze-thaw sap run, vacuum tubing collection, an evaporator's fuel demand, reverse osmosis, and syrup finishing, grading and bottling.

## Fit with the current system

- Reuses: `utility_tractor_75` and `skid_loader` for wood, tanks and barrels, `grain_truck_25t` for hauling, the seasonal fluid-run pattern behind `irrigate_run` and `[[land-water#Irrigation timing]]`, and `[[machinery-labor#Fuel and logistics]]` for fuel pricing.
- Reuses value-added processing (`engine/value-added-processing.ts#PROCESSING_LINES`, `#buildProcessingLine`, `#processValueAddedBatch`) for boiling, finishing and bottling, and `[[machinery-labor#Machinery wear]]` for pumps and the evaporator.
- Genuinely new: taps and spiles, tubing with a vacuum pump, a collection tank, an evaporator and burner, a reverse-osmosis unit, a finishing pan, a hydrometer, a filter press, a bottler and barrels; a weather-timed sap run.
- Closest existing analogue: the irrigation pivot run plus a processing line. Not a relabel: sap flow is freeze-thaw driven, the evaporator burns fuel for hours, and the product is graded syrup, not water or a crop lot.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Stand: sugar maples on suitable ground, tapped at a size that does not harm the tree; tapping is annual.
- Weather: sap runs on freeze-thaw cycles in late winter and early spring; a warm spell ends the season.
- Collection: gravity tubing on slope, vacuum where the terrain allows; leaks cost sap.
- Processing: sap is boiled to syrup, finished, filtered, graded and bottled; fuel is the dominant cost.
- Labour: tapping, line repair, daily boiling, cleanup and bottling, concentrated in a few weeks.

## Implementation proposal

1. Data-only stage:
   - `catalog/data/equipment.json`: add `specialist` rows `maple_taps_and_spiles`, `sap_tubing_vacuum`, `sap_collection_tank`, `evaporator_and_burner`, `reverse_osmosis`, `finishing_pan`, `syrup_filter_press`, `bottler` and `syrup_barrels`. They carry `construct` or `haul` until new capabilities exist, `mount: self_propelled`, `tier: T1`, `crop_scope` for the maple crop and `estimate`/`low` provenance.
   - No new products or chains: syrup grades and prices belong to the crop plan.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `collect_sap`, `boil_sap`, `run_ro` and `bottle_syrup`; the sap run should be weather-gated like `irrigate_run`.
   - `engine/value-added-processing.ts`: an evaporator line with fuel per litre of sap, an RO line that removes water before boiling, and a finishing and bottling line.
   - Tool surface: `buy_machine`, `create_operation_work_order`, `process_value_added`, `market_sell`, `refuel_machine`; no new tool family.
   - Work-order operations: a seasonal sap collection run, a boiling order, and a bottling batch.
3. Calibration stage: sap per tap, sugar content, fuel per gallon of syrup, RO savings and grade mix against Iowa producer references.

Existing runs stay byte-identical because none of these rows are in the starting fleet and no opening crop uses the maple profile.

## Equipment and facilities

All capacities and prices are `estimate` and need producer and dealer input.

- Taps, spiles and tubing: hundreds of taps per acre of sugarbush; tubing is cheap per tap and labour is not.
- Vacuum pump and collection tank: sized in hundreds to thousands of gallons of sap.
- Evaporator and burner: wood or oil fired, sized in taps it can serve; the sugarhouse must be ventilated.
- Reverse osmosis: removes a large share of water before boiling; the fuel saving is the payback.
- Finishing: pan, hydrometer, filter press, bottler and barrels.
- Buildings: sugarhouse, wood or fuel store and a retail area; reuse the existing structure kinds where possible.

## Markets and buyers

Equipment comes from maple-supply dealers, used sugarhouse auctions and farm stores. The enterprise it serves sells syrup to bulk packers in barrels, at the farm gate and at farmers markets, and to grocery and restaurant buyers. Grade and colour set the price, and the season's crop is small enough that one bulk buyer can dominate.

## Economics

Provisional only (`estimate`): taps per acre, syrup yield per tap, fuel per gallon, RO payback and grade mix. Calibration must show that a small sugarbush covers fuel, labour and capital at Iowa prices and that retail bottling earns its labour premium; the evaporator must not boil free sap.

## Data requests (external sources needed)

- USDA NASS maple syrup production and value for Iowa.
- Iowa maple producer association and ISU Extension woodland publications.
- Dealer prices for taps, tubing, vacuum pumps, evaporators, RO units and bottlers.
- Sap sugar content, fuel per gallon and grade distribution.
- Woodland management and leasing rules for tapping.

Each missing item blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing:

- `[[machinery-labor#Fuel and logistics]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[land-water#Irrigation timing]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[catalog#Catalog bundle]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections and add a maple equipment note to the operations catalog. Do not add it to lat.md before implementation.

## Risks and open questions

- The season is short and weather-driven; one warm spell can end it.
- Fuel cost and evaporator efficiency dominate the economics.
- Tree health and tapping rules are a real constraint, not a detail.
- Grade mix and buyer concentration make the market thin.
- Gameability: taps per tree and sap per tap must be bounded.

1. Is the sugarbush a perennial block or a woodland enterprise?
2. Is boiling a work order with fuel, or a processing line?
3. Does RO need its own state, or is it a yield multiplier?
4. Are barrels inventory or a sale unit?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A sap run only starts on a freeze-thaw day and stops when the season ends.
- An evaporator cannot boil more sap than its fuel and capacity allow.
- RO reduces fuel per gallon but costs capital and maintenance.
- A bottling batch inherits the syrup lot's grade and spoilage gates.
