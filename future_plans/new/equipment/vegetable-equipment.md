# Vegetable equipment (equipment)

Status: proposed, not implemented.
Priority: P1.
Group: new.
Related: [vegetable-enterprise.md](../crops/vegetable-enterprise.md), [tomatoes.md](../crops/tomatoes.md) and the other vegetable crop plans.

## Why Iowa

Iowa's fresh-market vegetable sector runs on small, shared equipment: CSAs, farmers-market growers, high-tunnel and field operations, U-pick farms, and processing contracts for sweet corn, green beans, cabbage and peas. It is concentrated near Des Moines and in eastern Iowa, and it is a genuinely different capital model from row-crop farming: beds rather than rows, plastic and drip rather than a pivot, hand harvest rather than a combine, and a wash line and cooler rather than a grain bin.

This is the shared equipment document for the whole vegetable enterprise. The umbrella plan defines the enterprise mechanics and each crop plan carries its own agronomy; this document owns the machines, tools and pack-shed capital.

What the benchmark cannot test today: forming beds, laying plastic mulch, transplanting, precision seeding, cultivation and weeding in beds, drip irrigation, harvest crates, wash/pack, cooling and delivery.

## Fit with the current system

- Reuses: `utility_tractor_75` and `row_crop_tractor_150` as power units, the existing `weed` capability on `mechanical_weeder` and `row_hoe`, `roller`, `mulcher`, `stone_picker`, `sprayer_pull_60ft`, `skid_loader_forks` for crates, and `flower_cutter` as a harvest analogue.
- Reuses postharvest and cold-chain seams (`engine/postharvest.ts#POSTHARVEST_LINES`, `engine/postharvest.ts#processHarvestLot`) with `[[flowers#Quality, storage, and postharvest]]` and `[[flowers#Cooler capacity and enterprise budget]]`.
- Reuses crop completion, market sale paths and work orders (`[[crops#Yield and harvest]]`, `[[marketing-channels#Direct channels]]`, `[[scheduler#Work orders]]`, `[[machinery-labor#Machinery wear]]`).
- Genuinely new: bed shaper, plastic mulch layer, transplanter, precision seeder, tine weeder and bed cultivator, drip reel and injector, harvest crates, wash/pack line, walk-in cooler and a refrigerated delivery vehicle; bed-based geometry and hand-harvest capacity.
- Closest existing analogue: the 8-row planter, mechanical weeder and flower cutter. Not a relabel: vegetables are planted as transplants and dense beds, mulched and drip-irrigated, picked repeatedly by hand, washed and cooled, and delivered fresh.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Ground and beds: shaped raised beds, plastic mulch for warm crops, bare beds for greens and roots; stones picked first.
- Calendar: transplant and seed windows across the season, succession plantings, and repeated harvests.
- Water and nutrients: drip lines with fertigation; the pivot does not fit a vegetable bed.
- Pests and weeds: cultivation, hand weeding, row cover and sprayed inputs; plastic changes the weed and disease profile.
- Harvest form: hand-picked into crates, washed, graded, cooled and sold fresh; processing crops are the exception.

## Implementation proposal

1. Data-only stage:
   - `catalog/data/equipment.json`: add tractor-mounted rows `bed_shaper_3pt`, `plastic_mulch_layer`, `transplanter_2row`, `precision_seeder_4row`, `tine_weeder` and `drip_reel_injector`, and self-propelled `specialist` rows `harvest_crates`, `wash_pack_line`, `walk_in_cooler` and `refrigerated_delivery_van`. They carry existing enum values (`till`, `plant`, `weed`, `irrigate_run`, `harvest`, `haul`, `construct`) until new capabilities exist, with `estimate`/`low` provenance and `crop_scope` set to the vegetable ids.
   - No new products or chains: crops, yields and prices belong to the crop plans.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `bed_shape`, `lay_mulch`, `transplant`, `seed_precision`, `irrigate_drip`, `wash_pack`, `cool_produce` and `deliver_produce`; extend `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` so each binds to the right machine and `required_power_hp`.
   - `engine/postharvest.ts`: wash/pack and cooler capacity as postharvest lines and storage gates.
   - Tool surface: `buy_machine`, `create_operation_work_order`, `store_produce`, `market_sell`, `get_action_capacity`; no new tool family.
   - Work-order operations: bed prep, mulch, transplant, seed, cultivate, drip run, harvest haul and delivery run.
3. Calibration stage: acres per hour per implement, crates per acre, wash-line throughput, cooler capacity and delivery route against Iowa market-garden budgets.

Existing runs stay byte-identical because none of these rows are in the starting fleet and no opening field uses a vegetable crop.

## Equipment and facilities

All capacities and prices are `estimate` and need dealer and extension input.

- Bed shaper and plastic layer: tractor-mounted, one or two beds per pass; low thousands each `estimate`.
- Transplanter and precision seeder: one to four rows; the transplanter needs a crew riding it.
- Cultivation: reuse `mechanical_weeder` and `row_hoe`; the bed cultivator and tine weeder are lighter and shallower.
- Drip: a reel, filter and injector per block; hundreds to low thousands.
- Crates: stackable harvest crates, dozens to hundreds per acre per picking.
- Wash/pack: sink, spray table, grading table and scales; a walk-in cooler sized in dozens of crates; a refrigerated van.
- Buildings: pack shed and cooler; reuse the existing structure kinds where possible.

## Markets and buyers

Equipment comes from vegetable-equipment dealers, farm auctions and catalogs; used implements are common. The enterprise it serves sells through farmers markets, CSAs, restaurants, grocery wholesalers, food hubs and processors. Grading and perishability are handled by the crop and enterprise documents; the equipment's job is to keep produce cold and unbruised.

## Economics

Provisional only (`estimate`): capital per acre falls as the operation grows, and labour binds before machinery on small farms. A calibration pass must prove (a) bed, mulch and drip capacity plausibly match a market-garden acreage, (b) wash/pack and cooler throughput match a plausible harvest peak, and (c) no farm can wash and cool unlimited produce with one cooler. Every number here is uncalibrated.

## Data requests (external sources needed)

- ISU Extension vegetable budgets, market-garden and pack-shed publications.
- USDA NASS Iowa vegetable acreage and value data.
- Dealer prices for bed shapers, mulch layers, transplanters, seeders, drip reels, crates and coolers.
- Wash-line and cooler sizing per acre and per crop.
- FSMA Produce Safety Rule and Iowa GAP requirements for wash water and cold storage.
- Refrigerated delivery vehicle costs and route capacity.

Each missing item blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing:

- `[[crops#Yield and harvest]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[marketing-channels#Direct channels]]`
- `[[compliance-trade#Food safety]]`
- `[[machinery-labor#Equipment cross-cutting behavior]]`
- `[[machinery-labor#Machinery wear]]`
- `[[land-water#Irrigation timing]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[catalog#Catalog bundle]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections and add a vegetable equipment note to the operations catalog. Do not add it to lat.md before implementation.

## Risks and open questions

- Hand labour can dominate the action budget and crowd out other enterprises.
- Cooler and wash-line capacity are the easiest thing to game; they must be enforced, not decorative.
- Perishability means one missed harvest can spoil a lot; the failure must be legible.
- Plastic mulch is waste and its removal labour is real.
- Scale mismatch: one set of equipment must serve both a CSA garden and a processing contract.

1. Are crates a machine, an inventory item, or a storage capacity?
2. Is the cooler a machine or a structure with capacity?
3. Does transplanting need a crew, or an aggregate hours cost?
4. Should processing vegetables share this equipment or use row-crop machinery?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A bed shaper cannot exceed its working width or tractor power requirement.
- A transplanter cannot plant more acres per hour than its crew and speed allow.
- Cooler and wash-line capacity bound produce through a tool argument.
- A delivery run cannot move more crates than the van's payload.
- Drip irrigation runs only on fields with a drip block, and a pivot does not substitute.
