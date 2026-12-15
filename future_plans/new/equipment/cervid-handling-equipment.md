# Cervid handling equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [farmed-deer-and-elk.md](../animals/farmed-deer-and-elk.md).

## Why Iowa

Iowa's farmed elk and deer live behind high fence and are handled rarely but dangerously. The equipment that defines the enterprise is a tall perimeter fence, gates and a double entry, a corral that funnels into a solid-sided alley, and a squeeze chute that can restrain an elk for TB testing, tagging, antler work or velvet harvest. Iowa cervid farms are few and small, so the capital per head is very high and the handling facility, not the field machine, is the enterprise.

What the benchmark cannot test today: fence as an escape barrier, a chute that restrains a wild-minded animal, sedation-and-restraint records, and the cost of compliance testing.

## Fit with the current system

- Reuses: the `specialist` machine kind and `construct` capability in `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, machine wear and repair (`[[machinery-labor#Machinery wear]]`), acquisition (`[[machinery-labor#Acquisition and auctions]]`) and work orders (`[[scheduler#Work orders]]`).
- Reuses: the proposed livestock-handling capabilities from [small-ruminant-and-bison-handling-equipment.md](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md) (`crush_livestock`, `weigh_livestock` - proposed there, not yet in the equipment operations enum) and routine procedures in `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (`[[livestock-systems#Routine procedures]]`).
- Reuses: housing and pasture structures (`[[livestock-systems#Housing and grazing]]`, `[[community-welfare#Housing and pasture]]`).
- Genuinely new: high-fence sections as a constructed asset, a cervid squeeze with a drop floor, and a sedation/restraint record that gates procedures.
- Closest existing analogue: the bison working chute. Not a relabel: cervids are lighter but far more flighty, can clear cattle panels, and need a taller solid-sided alley and a quieter squeeze.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Fence: 8-10 ft woven wire or high-tensile perimeter, corner bracing, gates, and a double-entry vestibule so an animal cannot bolt when a vehicle enters.
- Handling: a corral, a curved or straight solid alley, a squeeze with a drop floor, and a loading chute to a stock trailer.
- Procedures served: TB and brucellosis testing, CWD sampling and tagging, antler sawing, velvet harvest, vaccination, hoof care, and sorting for sale.
- Labour: a vet plus two or three handlers; elk bulls are dangerous and require sedation.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`):
   - Rows: `cervid_high_fence_section`, `cervid_gate_vestibule`, `cervid_corral_panels`, `cervid_solid_alley`, `cervid_squeeze_chute`, `cervid_drop_floor`, `cervid_loading_chute`, `cervid_stock_trailer` and `cervid_scale_crate`.
   - All `specialist` except the fence section, which is `construct`; `mount: self_propelled`, `tier: T1`, `crop_scope: []`, provenance `estimate`/`low`.
   - No new products: venison and antler belong to the species document.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `handle_cervid`, `test_cervid` and `harvest_velvet`; `engine/application-constraints.ts#CONSTRUCT_SUB_TASKS` gains `build_high_fence`.
   - `engine/routine-husbandry.ts`: a squeeze reduces complication risk; TB testing, antler sawing and velvet harvest are refused without a squeeze and sedation record.
   - `engine/herd-work.ts#HERD_WORK_KINDS`: weighing and sorting require the scale crate.
   - Tool surface: `buy_machine`, `start_work_order`, `manage_livestock`, `manage_herd_work`; no new tool family.
3. Calibration stage: crew size and minutes per procedure, escape rates by fence condition, and squeeze throughput against Iowa cervid-farm references.

Existing runs stay byte-identical because no starting fleet or default herd references these rows.

## Equipment and facilities

All capacities and prices are `estimate`.

- High fence: per linear foot, thousands per acre at a farm scale; gates and vestibule extra.
- Corral panels and solid alley: dozens of feet, thousands.
- Squeeze chute with drop floor: one animal, tens of thousands for a hydraulic elk unit.
- Loading chute and stock trailer: thousands to tens of thousands.
- Scale crate: one animal, low thousands.

## Markets and buyers

Equipment comes from cervid and bison equipment fabricators, farm auctions and fence contractors. The enterprise it serves sells venison to processors, antler to buyers, hunts to preserve customers and breeding stock to other farms. Handling quality shows up as lower injury and escape losses rather than as a higher price.

## Economics

Provisional only (`estimate`): handling capital dominates the cervid budget, and a small herd may never amortise a hydraulic squeeze. A calibration pass must show diminishing returns (a cheap alley is not worth it for two elk, a hydraulic squeeze is not worth it for two deer), that escape losses fall with fence condition, and that no herd earns a risk-free premium by skipping testing.

## Data requests (external sources needed)

- Fence and gate prices per foot from Iowa contractors.
- Squeeze and chute prices from cervid-equipment dealers.
- USDA APHIS and IDALS testing volume and procedure times.
- Cervid-farm budgets from an association or ISU Extension.
- Escape and injury loss rates from a cervid farm or vet.

Each missing number blocks a calibration claim; without them the rows stay provisional.

## lat.md call-outs

Existing: `[[catalog#Catalog bundle]]`, `[[catalog-domains#Operations catalogs]]`,
`[[machinery-labor#Machinery wear]]`, `[[machinery-labor#Acquisition and auctions]]`,
`[[machinery-labor#Equipment cross-cutting behavior]]`, `[[scheduler#Work orders]]`,
`[[livestock-systems#Housing and grazing]]`, `[[livestock-systems#Routine procedures]]`,
`[[community-welfare#Housing and pasture]]`, `[[tool-catalog#Machinery and labor]]`.

When implemented, update the operations catalog and housing sections with a cervid handling note. Do not edit lat.md before implementation.

## Risks and open questions

- Injury to handlers and animals is the main physical risk; a cheap chute is not a safe chute.
- Fence failure is an escape and liability event, not a maintenance chore.
- Sedation requires a vet and has real welfare and mortality risk.
- The equipment is expensive relative to a tiny herd, so the benchmark must not make it free money.

1. Is the high fence a machine row, a structure, or a land improvement?
2. Does the squeeze gate the procedure outright, or only change complication risk?
3. Is velvet harvest a routine procedure or its own work order?
4. Can the bison chute be reused with a cervid profile instead of new rows?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- TB testing or antler work is refused without a squeeze and a sedation record.
- A failed fence creates a priced escape incident and blocks the sale path.
- Handling throughput and complication rates stay within their bands across a 200-seed sweep.
