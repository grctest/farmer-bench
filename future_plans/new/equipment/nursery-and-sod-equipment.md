# Nursery and sod equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [christmas-tree-equipment.md](./christmas-tree-equipment.md), [vegetable-equipment.md](./vegetable-equipment.md).

## Why Iowa

Iowa has sod farms supplying turf for lawns, sports fields and roadside work, and nurseries and garden centers growing shade trees, shrubs, perennials and container stock for landscaping and retail. Both are real Central-Iowa enterprises around the Des Moines metro and Ames, and both are defined by harvest equipment: a sod cutter that slices and rolls turf, and a tree spade, nursery digger, baller and burlap line that lift a tree with its root ball intact. Neither is a row-crop operation, and neither is modelled today.

What the benchmark cannot test today: harvesting a living product without killing it, root-ball weight and handling, container inventory that overwinters, and sod as a repeated-cut field.

## Fit with the current system

- Reuses: `specialist` kind and `harvest`/`construct` operations in `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, machine wear and repair (`[[machinery-labor#Machinery wear]]`), acquisition (`[[machinery-labor#Acquisition and auctions]]`) and work orders (`[[scheduler#Work orders]]`).
- Reuses: perennial stand and orchard husbandry in `[[crops#Orchard and perennial husbandry]]` (`engine/agronomy.ts`), protected cultivation (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES` nursery kind) and `[[crops#Greenhouse climate and IPM]]` (`engine/greenhouse-climate.ts`).
- Reuses: postharvest storage and cooler capacity (`engine/postharvest.ts#POSTHARVEST_LINES`, `[[flowers#Cooler capacity and enterprise budget]]`) and direct sales (`[[marketing-channels#Direct channels]]`).
- Genuinely new: a transplant/root-ball handling operation, sod as a repeated-cut field, container overwintering, and a nursery-stock inventory that ages.
- Closest existing analogue: the orchard/perennial block plus the vegetable transplanter. Not a relabel: the product is a living plant moved with soil attached, and the customer is a landscape or garden-center market, not a food buyer.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Sod: a perennial grass stand grown one to two seasons, cut in strips, rolled, stacked and delivered fresh or held briefly cooled.
- Nursery stock: field-grown trees lifted with a tree spade or digger, balled and burlapped, or container-grown stock moved, overwintered and shipped.
- Calendar: sod harvest spring to fall, digging in dormancy for bare-root and in-season for balled stock, container shipping through the garden-center season.
- Labour: a crew per harvest machine, hand lifting for container stock, and delivery crews.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`):
   - Rows: `sod_cutter`, `sod_roller`, `tree_spade_32in`, `nursery_digger`, `root_baller`, `burlap_wrapper`, `container_potting_line` and `nursery_delivery_trailer`.
   - All `specialist`, `tier: T1` or `T2`, `crop_scope: []`, provenance `estimate`/`low`.
   - No new products here: sod and nursery-stock ids belong to a crop document.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `lift_sod`, `dig_nursery`, `ball_root`, `pot_container` and `deliver_live_goods`.
   - `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`: bind the tree spade to `required_power_hp` and the sod cutter to its working width.
   - `engine/postharvest.ts`: a live-goods line with a short shelf life and a bruise/root-damage grade.
   - Tool surface: `buy_machine`, `create_operation_work_order`, `store_produce`, `market_sell`.
3. Calibration stage: squares of sod per hour, trees lifted per day, root-ball survival share, and container overwinter loss against Iowa nursery and sod-farm references.

Existing runs stay byte-identical because no starting fleet or field uses these rows.

## Equipment and facilities

All capacities and prices are `estimate`.

- Sod cutter: a walk-behind or tractor-mounted unit, hundreds to low thousands; roller and stacker extra.
- Tree spade: 32-inch gate, thousands; larger gates cost much more and need a bigger tractor.
- Nursery digger and undercutter: field-scale, thousands.
- Root baller and burlap wrapper: tree-sized, low thousands.
- Potting line: hundreds of pots per day, thousands.
- Delivery trailer: open-deck or van, thousands to tens of thousands.

## Markets and buyers

Equipment comes from turf-equipment dealers, nursery-supply catalogs, farm auctions and tractor dealers. The enterprise it serves sells sod to landscapers, homeowners and contractors, and nursery stock to garden centers, landscapers and retail customers. Sod is perishable within days of cutting; trees are heavy and need a delivery slot.

## Economics

Provisional only (`estimate`): sod capital is modest but labour- and land-intensive, while nursery equipment is heavy capital for a small acreage. A calibration pass must prove sod revenue per acre plausibly covers repeated harvest, that a tree spade is only justified at scale, and that overwinter loss is a real cost rather than a rounding error.

## Data requests (external sources needed)

- Iowa sod acreage and price data from USDA NASS or an Iowa turf association.
- Iowa nursery inventory and sales data from USDA NASS surveys.
- Dealer prices for sod cutters, tree spades, diggers, ballers and potting lines.
- ISU Extension horticulture budgets for sod and container nursery production.
- Root-ball survival and overwinter loss rates from a nursery.

Each missing number blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing: `[[catalog#Catalog bundle]]`, `[[catalog-domains#Operations catalogs]]`,
`[[machinery-labor#Machinery wear]]`, `[[machinery-labor#Acquisition and auctions]]`,
`[[machinery-labor#Equipment cross-cutting behavior]]`, `[[scheduler#Work orders]]`,
`[[crops#Orchard and perennial husbandry]]`, `[[crops#Greenhouse climate and IPM]]`,
`[[crop-operations#Specialty post-harvest and protected cultivation]]`,
`[[marketing-channels#Direct channels]]`, `[[tool-catalog#Machinery and labor]]`.

When implemented, update the operations catalog and the perennial-husbandry section with a live-goods harvest note. Do not edit lat.md before implementation.

## Risks and open questions

- Living-product handling has a mortality cost that a grain model does not: a bruised root ball dies weeks later.
- Sod is heavy and perishable, so weather and delivery slots bind.
- Nursery stock is an inventory that ages and can be lost to a hard winter.
- Container stock is the easy path to game: infinite pots with no space cap.

1. Is sod a crop stand with repeated cuts, or its own enterprise?
2. Is nursery stock an inventory good, a perennial stand, or both?
3. Should root-ball survival be a grade or a mortality draw?
4. Do container plants share the protected structure capacity or have their own yard?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A sod field cannot be cut twice in one day beyond its rows per pass.
- A tree spade cannot lift a tree larger than its gate through a tool argument.
- Root-damaged stock grades below A and its sale price reflects it.
- Container inventory is bounded by yard space and overwinters with a seeded loss.
