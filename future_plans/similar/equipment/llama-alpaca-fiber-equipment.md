# Llama and alpaca fiber equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [llamas-alpacas.md](../animals/llamas-alpacas.md).

## Why Iowa

Iowa's camelid owners are small-acreage fiber producers, 4-H families and guard-llama keepers. Their capital is not field machinery: it is a shearing setup, a skirting and sorting table, a scale, handling gear, and either a small on-farm mill or a contract with a Midwest fiber mill. Alpaca and llama fleece is sold as raw blanket, roving or yarn at fiber fairs, yarn shops and online, so the equipment chain runs from animal restraint to a graded, stored bale.

What the benchmark cannot test today: shearing a non-sheep animal, grading and sorting a fleece by micron and contamination, and milling fiber as a small capacity-constrained process.

## Fit with the current system

- Reuses: the `specialist` machine kind and `construct` capability in `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, machine wear and repair (`[[machinery-labor#Machinery wear]]`), acquisition and auctions (`[[machinery-labor#Acquisition and auctions]]`), and work orders (`[[scheduler#Work orders]]`).
- Reuses the wool clip and fiber lot path in `engine/animal-enterprises.ts#shearWool` and `engine/livestock-husbandry.ts#applyWoolClip`, described in `[[livestock-systems#Routine procedures]]`.
- Reuses postharvest-style capacity gating from `engine/postharvest.ts#POSTHARVEST_LINES` as the model for a small mill's throughput, and direct sales (`[[marketing-channels#Direct channels]]`).
- Genuinely new: shearing and sorting rows, a carder and spinner with daily capacity in kilograms, a camelid chute, and a fleece-grade input that the clip reads.
- Closest existing analogue: the sheep wool path plus the flower cooler. Not a relabel: camelid fleece is graded by micron and contamination, the volume is tiny, and the mill is a processing step between raw fleece and saleable yarn.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Shearing: once a year in spring, on a mat or stand, with restraint and a helper; alpacas are usually shorn sitting, llamas standing.
- Sorting: skirt off the belly and leg wool, separate blanket from seconds and thirds, and grade by micron and color.
- Handling: halters, a scale, toe-nail and teeth gear, and a chute for vaccines and TB testing.
- Labour: a shearing crew day, sorting hours per fleece, and mill days; low volume but skill-heavy.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`):
   - Rows: `camelid_shearing_stand`, `fiber_skirting_table`, `fiber_scale`, `drum_carder`, `fiber_picker`, `spinning_wheel`, `camelid_chute` and `fiber_wash_tub`.
   - All `specialist`, `mount: self_propelled`, `tier: T1`, `crop_scope: []`, provenance `estimate`/`low`.
   - No new products or chains: fiber product ids belong to the species document.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `shear_fiber` and `process_fiber`; `engine/application-constraints.ts` rates the carder and spinner by throughput, not by tractor power.
   - `engine/animal-enterprises.ts#shearWool`: read the shearing stand's presence and the fleece grade; a missing stand raises complication and slows the clip.
   - `engine/value-added-processing.ts#PROCESSING_LINES`: a `fiber_mill` line converting raw fleece into roving or yarn by weight, with yield loss from skirting.
   - Tool surface: `buy_machine`, `manage_livestock`, `process_value_added`; no new tool family.
3. Calibration stage: fleece kg per head, skirting loss share, carder and spinner throughput, and yarn price against Iowa fiber-market references.

Existing runs stay byte-identical because no starting fleet or default herd references these rows.

## Equipment and facilities

All capacities and prices are `estimate`.

- Shearing stand and mat: one animal at a time, hundreds.
- Skirting table and scale: one fleece, hundreds.
- Drum carder and picker: kilograms per day, low thousands.
- Spinning wheel or small mill: kilograms per day, thousands.
- Camelid chute: one to two animals, low thousands.
- Wash tub and drying rack: one batch, tens to hundreds.

## Markets and buyers

Equipment comes from fiber-supply catalogs, farm stores, used fiber-festival sales and mill suppliers. The fleece it handles sells to fiber co-ops, small mills, yarn shops, spinners and breeding-stock buyers at fiber fairs. Grading and contamination are the price drivers, and the equipment's job is to keep them honest.

## Economics

Provisional only (`estimate`): the capital is small but the fiber margin is thin, so a mill only pays back at a scale most Iowa camelid owners do not reach. A calibration pass must prove a mill's throughput and yield loss, show a contract-mill path prices out cheaper at small flocks, and confirm no premium fleece is risk-free arbitrage.

## Data requests (external sources needed)

- Shearing contractor rates and equipment prices from Midwest camelid owners.
- Fiber mill processing fees, turnaround and yield-loss figures.
- Alpaca and llama fleece weights and micron-grade price reports.
- ISU Extension small-acreage livestock guidance.
- Carder and spinner throughput ratings from dealers.

Each missing number blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing: `[[catalog#Catalog bundle]]`, `[[catalog-domains#Operations catalogs]]`,
`[[machinery-labor#Machinery wear]]`, `[[machinery-labor#Acquisition and auctions]]`,
`[[machinery-labor#Equipment cross-cutting behavior]]`, `[[scheduler#Work orders]]`,
`[[livestock-systems#Routine procedures]]`, `[[marketing-channels#Direct channels]]`,
`[[tool-catalog#Machinery and labor]]`.

When implemented, update the operations catalog and the routine-procedures section with a fiber-mill note. Do not edit lat.md before implementation.

## Risks and open questions

- Fiber demand is thin and faddish, and mill capacity can sit idle for months.
- Contaminated or poorly skirted fleece cannot be fixed later; grading discipline is the whole value chain.
- Shearing injuries are a real welfare concern.
- A small mill competes with contract mills that are cheaper at low volume.

1. Is the mill owned or contracted at typical Iowa flock sizes?
2. Does fleece grade come from the animal's genetics, the shearing day, or both?
3. Should yarn be a processed inventory good or a direct-sale product?
4. Do camelids share the sheep shearing equipment?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A clip cannot be processed into more yarn than its raw fleece weight allows.
- Carder and spinner output is bounded by their daily capacity through a tool argument.
- A fleece with heavy contamination grades below blanket and the sale price reflects it.
- Shearing without a stand raises complications within their published band across a 200-seed sweep.
