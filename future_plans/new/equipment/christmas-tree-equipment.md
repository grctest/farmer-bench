# Christmas-tree equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [christmas-trees.md](../crops/christmas-trees.md) (the enterprise this serves).

## Why Iowa

Iowa choose-and-cut farms plant, shear, cut, bale and retail conifers, and many of the same farms make wreaths from boughs. The work is small-scale and seasonal: a tree planter and mower in spring, a shearer in summer, and shakers, balers, netting and wagons in the few weeks before Christmas. The crop document adds the enterprise; this document adds the capital that makes it practical.

What the benchmark cannot test today: whether a mechanical shearer pays back on a few acres of trees, how a stump grinder or shaker changes the harvest crew, or why a choose-and-cut farm owns a bough cooler and a wreath machine rather than buying wreaths wholesale.

## Fit with the current system

- Reuses: `catalog/equipment.ts#MachineSchema` and the machine row shape in `catalog/data/equipment.json`; the starting machines `utility_tractor_75`, `skid_loader` with forks, `mulcher`, `mechanical_weeder` and `grain_truck_25t`; `engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL` and `#repairMachine`; `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine` and `#leaseMachineCostCents`; and `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.
- Genuinely new: tree-specific machine rows; block-scoped capabilities (`plant_trees`, `shear_trees`, `grind_stumps`, `shake_trees`, `bale_trees`, `make_wreath`); optional capacity fields such as trees per hour, bales per hour and cooler bough capacity.
- Closest existing analogue: the flower cutting bar and bunching wagon (`flower_cutter`) plus the skid loader. Not a relabel: a Christmas tree is cut whole, sheared for grade over several years, shaken and baled, and the wagon carries trees and customers rather than flower bunches.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Calendar: spring planting and mowing, summer shearing, late-November to December cutting and retail, and bough harvest for wreaths.
- Machine work: mow row middles, shear leaders and sides, clear stumps after cutting, shake and bale cut trees, net them, and haul them to a retail area.
- Pests and hazards: deer browsing, mites, aphids, sawflies and needle cast shape the stand; the shaker, stump grinder and chipper are the serious injury risks.
- Harvest form: hand cut with a saw, then machine shaken, baled and netted; wreaths are a workshop product, not a field operation.
- Labour: shearing is skilled hand work that a machine only partly replaces; the harvest peak is short and crew-heavy.

## Implementation proposal

1. Data-only stage: rows in `catalog/data/equipment.json` for `tree_planter` (planter, tractor mount, `plant_trees`), `tree_shearer` (specialist, tractor mount, `shear_trees`), `stump_grinder` (specialist, tractor PTO, `grind_stumps`), `tree_shaker` (specialist, tractor mount, `shake_trees`), `tree_baler` (specialist, `bale_trees`), `wreath_machine` (specialist, workshop, `make_wreath`) and `choose_and_cut_wagon` (trailer, `haul`). Every row fills the MachineSchema fields (`id`, `name`, `kind`, `tier`, `mount`, `required_power_hp`, `working_width_m`, `acres_per_hour`, purchase/used/lease prices, `capabilities`, `crop_scope`, `provenance`, `lead_time_days`), keeps `crop_scope: []` because conifer block ids are not annual crop ids, and is tagged `estimate`/low. No row enters `starting_fleet`.
2. Mechanics stage: add the new operations to `catalog/equipment.ts#EQUIPMENT_OPERATIONS`; bind them to the bound machine's own capabilities and `required_power_hp` in `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; let `engine/christmas-tree-enterprise.ts` (proposed in the crop document) read installed equipment to cut owner hours or raise the acres one action covers, leaving current behaviour when nothing is installed. Tool surface: `buy_machine`, field work orders for mowing and planting, and the `manage_christmas_trees` actions for shearing, cutting and retail; wreath making reuses the value-added processing line. Costs come from the catalog price fields, fuel via `machineFuelBurnL`, wear via `applyMachineWear`, and implement fouling via `tools/registry/machinery-logistics.ts#implementFoulingPct`.
3. Calibration stage: capital per bearing acre, hours saved per shearing, trees per hour at shake-and-bale, and seasonal utilisation against Iowa grower budgets.

Existing runs stay byte-identical because the rows are absent from the starting fleet and no opening block invokes the new operations.

## Equipment and facilities

All capacities and prices are `estimate`.

- Tree planter: a few hundred to a thousand seedlings per day with a crew; low thousands.
- Mechanical shearer: one to a few acres per day depending on tree size; thousands to tens of thousands. Hand shears and ladders remain a cheaper alternative.
- Stump grinder: tens of stumps per day; thousands. Tree shaker: a few hundred trees per day; thousands.
- Tree baler and netting: a few hundred trees per day; low thousands. Choose-and-cut wagon: tens of trees or a dozen visitors per trip; low thousands.
- Wreath machine, bough baler and worktable: dozens to hundreds of wreaths per day; hundreds to low thousands.
- Facilities: a bough cooler, a shaking and baling shed, a retail barn and a gravel lot. Capacities are in boughs, trees per day and visitor parking `estimate`.

## Markets and buyers

Equipment comes from forestry and nursery suppliers, farm auctions and used dealers; balers and shakers are often bought used. The enterprise sells choose-and-cut trees, wholesale trees, wreaths and boughs. Custom shaking or baling is a real alternative for a small farm, so the equipment decision is partly a make-or-buy choice.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Machine capital | no anchor | `estimate` | Per row, new and used |
| Hours saved per shearing pass | no anchor | `estimate` | Acres and tree size |
| Wreath output per hour | no anchor | `estimate` | Machine and crew |

A calibration pass must prove capital, hours saved and seasonal utilisation inside sourced bands, and that owning a shaker or baler beats custom hire only at a plausible acreage. No single season may become risk-free money from equipment alone.

## Data requests (external sources needed)

- ISU Extension Christmas-tree production guidance and Iowa grower records: trees sheared per hour, harvest crew size, bale and net time, wreath output.
- Dealer and auction price lists for tree planters, shearers, stump grinders, shakers, balers and wreath machines.
- Bough cooler temperature and humidity specifications, and retail visitor counts from choose-and-cut farms.
- Custom shaking, baling and netting rates in Central Iowa.

Each missing number blocks a calibration claim and keeps every row `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[machinery-labor#Contractor capacity]]`
- `[[scheduler#Work orders]]`
- `[[marketing-channels#Direct channels]]`

When implemented, update the orchard section with an equipment note and the operations catalog with the new capabilities. Do not edit lat.md before implementation.

## Risks and open questions

- A short season means machines sit idle most of the year, and a small farm may never justify a shaker or baler.
- Stump grinders, shakers and chippers are injury risks; shearing quality still depends on the hand.
- Retail weather can erase a season regardless of equipment.

1. Is shearing a work order on the block or a direct block action with owner hours?
2. Does the wagon carry trees, customers, or both, and is that two capacity units?
3. Should wreath making be a processing line or a workshop machine row?
4. Is custom shaking and baling modelled as contractor capacity or as a service purchase?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A shearing action with the shearer installed costs fewer owner hours than one without, and never exceeds the daily owner cap.
- A baler cannot bale more trees than its published hourly capacity, and a bough cooler cannot accept more boughs than its capacity.
- Christmas-tree equipment never appears as a valid machine for an annual crop order.
- A farm below the payback acreage loses money on the machine across a seeded price sweep.
