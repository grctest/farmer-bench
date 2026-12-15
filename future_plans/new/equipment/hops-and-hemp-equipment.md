# Hops and hemp equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [hops.md](../crops/hops.md), [hemp.md](../crops/hemp.md) (the two enterprises this serves).

## Why Iowa

Iowa has small commercial hop yards serving craft breweries and homebrew shops, and licensed hemp growers producing grain, fiber and floral hemp under a state program. Both are P3 specialty crops with small acreage, and both need post-harvest equipment that is out of proportion to the field acreage: hops need a trellis, a picker, a kiln and a pellet mill, and hemp needs a header, a swather, a dryer and a decorticator.

What the benchmark cannot test today: whether a hop kiln and pellet mill pay back on a few acres, how a hemp fiber line differs from a grain line, or why a grower with both crops would still own two separate equipment sets.

## Fit with the current system

- Reuses: `catalog/equipment.ts#MachineSchema` and the machine row shape in `catalog/data/equipment.json`; `utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `sprayer_pull_60ft`, `combine_class7`, `grain_header_20ft`, `baler_hay_equipment`, `grain_truck_25t`; `engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL`; `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; and `engine/value-added-processing.ts#PROCESSING_LINES`, `#buildProcessingLine`, `#processValueAddedBatch`.
- Genuinely new: trellis materials and a post driver; bine cutter and cone picker; hop kiln, pellet mill, vacuum sealer and moisture meter; hemp header, swather, retting and decortication line, fiber baler and seed cleaner; capabilities `cut_bines`, `pick_cones`, `dry_hops`, `pelletize_hops`, `cut_hemp`, `ret_hemp`, `decorticate_hemp`, `bale_fiber`.
- Closest existing analogue: the forage cutter and baler for hemp, and the flower cutting bar for hops. Not a relabel: hops are dried and pelletised to a brewery specification, and hemp fiber is retted and decorticated before it can be sold.

The two enterprises share little. A tractor, the pull sprayer, the grain truck and a drying structure are the only common capital; the trellis, picker, kiln and pellet mill have no hemp use, and the swather, decorticator and fiber baler have no hop use. They are grouped in one document only because both are small P3 specialty crops, not because one equipment set serves both.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Hops: perennial trellis yard; train bines in spring, cut and pick cones in late summer, kiln dry promptly, pelletise and cold store. Downy mildew is the central Iowa constraint, and a wet or late harvest loses grade.
- Hemp: annual crop; grain is combined and cleaned, fiber is swathed, retted, baled and decorticated, and floral hemp is handled under license and testing. A dual harvest between seed and fiber is a real decision.
- Machine work: both crops need harvest equipment that is gentler than a grain combine, and both need drying before storage.
- Labour: harvest windows are narrow and hand-assisted, and the processing lines run after the field work.

## Implementation proposal

1. Data-only stage: rows in `catalog/data/equipment.json` for `trellis_post_driver` (loader, `construct`), `hop_bine_cutter` (mower, `cut_bines`), `hop_cone_picker` (specialist, `pick_cones`), `hop_kiln` (specialist, `dry_hops`), `hop_pellet_mill` (specialist, `pelletize_hops`), `hop_sealer` (specialist, `construct`), `hemp_header` (header, combine mount, `harvest`), `hemp_swather` (mower, `cut_hemp`), `hemp_retting_wrapper` (specialist, `ret_hemp`), `hemp_decorticator` (specialist, `decorticate_hemp`), `fiber_baler` (baler, `bale_fiber`) and `hemp_seed_cleaner` (specialist, `construct`). Every row fills the MachineSchema fields (`id`, `name`, `kind`, `tier`, `mount`, `required_power_hp`, `working_width_m`, `acres_per_hour`, purchase/used/lease prices, `capabilities`, `crop_scope`, `provenance`, `lead_time_days`); `crop_scope` names `hop` and hemp crop ids only where they are annual crop ids, otherwise stays `[]`; all rows are `estimate`/low and none enters `starting_fleet`.
2. Mechanics stage: add the new operations to `catalog/equipment.ts#EQUIPMENT_OPERATIONS`; bind field harvest operations through `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` with `required_power_hp`; add hop and hemp drying and processing profiles to `engine/value-added-processing.ts#PROCESSING_LINES`; let `engine/hops-enterprise.ts` and `engine/hemp-compliance.ts` (proposed in the crop documents) read installed equipment to gate or discount each step. Tool surface: `buy_machine`, field work orders for spraying, cutting and baling, and `manage_hops` / `manage_hemp` for train, dry, pelletise, ret and decorticate. Costs come from catalog prices, fuel via `machineFuelBurnL`, wear via `applyMachineWear`, and implement fouling via `tools/registry/machinery-logistics.ts#implementFoulingPct`.
3. Calibration stage: cone yield and drying ratio, pellet recovery, retting loss, decortication yield, hours per acre and utilisation against Iowa and Midwest references.

Existing runs stay byte-identical because no starting machine carries these capabilities, no opening farm has a hop yard or hemp field, and the processing profiles are absent from old saves.

## Equipment and facilities

All capacities and prices are `estimate`.

- Trellis: posts and wire per acre, installed by a post driver; a recurring replacement cost.
- Hop bine cutter and cone picker: fractions of an acre per day at the small end; thousands to tens of thousands.
- Hop kiln, pellet mill and sealer: a few hundred to a few thousand pounds of cones per batch; thousands to tens of thousands. Cold storage is a structure with a cone capacity.
- Hemp header and swather: tens of acres per day with a combine or tractor; thousands to tens of thousands. Retting wrapper and fiber baler: fractions to a few acres per day.
- Hemp decorticator: tonnes of stalk per hour at the small end; tens of thousands. Seed cleaner: fractions of a tonne per hour; thousands.
- Facilities: kiln shed, pelletising room, cold room, fiber barn and a locked sample area for hemp testing.

## Markets and buyers

Equipment comes from specialty suppliers, farm auctions and used dealers; a decorticator may be shared or custom-operated. Hops sell to breweries and homebrew shops, hemp grain to food and birdseed buyers, fiber to processors, and floral hemp to licensed extractors. Contract terms decide whether a pellet mill or a decorticator is worth owning.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Trellis and hop processing capital | no anchor | `estimate` | Per acre |
| Hemp harvest and fiber line capital | no anchor | `estimate` | Per acre and per tonne |
| Hours saved and throughput | no anchor | `estimate` | Machine dependent |

A calibration pass must prove throughput, losses and prices inside sourced bands, and that neither line earns risk-free money in its establishment years. Hops and hemp must share no machine that is not genuinely dual-purpose.

## Data requests (external sources needed)

- ISU Extension hops and hemp guidance, plus Midwest hop trials and Iowa brewery contract terms.
- Iowa Department of Agriculture and Land Stewardship hemp licensing and testing data.
- Dealer and auction prices for trellis drivers, pickers, kilns, pellet mills, decorticators and fiber balers.
- Grower records for drying ratios, retting loss, decortication yield, labour hours and cold-storage life.

Each missing number blocks a calibration claim and keeps every row `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Value-added processing]]`
- `[[compliance-trade#Specialty contracts and identity preservation]]`
- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[machinery-labor#Contractor capacity]]`
- `[[scheduler#Work orders]]`

When implemented, update the operations catalog with the new capabilities and add hop and hemp notes to the processing section. Do not edit lat.md before implementation.

## Risks and open questions

- Hop mildew and hemp THC testing can each destroy a lot; a pellet mill or decorticator bought for a good year can sit idle.
- Shared drying equipment could cross-contaminate products, so "shared" may be smaller than it looks.
- Small Iowa markets may not absorb the output of even one full line.

1. Do hops and hemp share a dryer at all, or are separate kiln and hemp dryer rows the honest model?
2. Is the decorticator owned, shared or custom-hired?
3. Is the hemp header a combine header with a crop scope, or a standalone machine?
4. Are pelletising and decortication processing lines or machine-bound work orders?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- No hemp fiber lot sells without a retting and decortication record, and no hop lot sells without a moisture grade.
- A shared machine is valid only for the capabilities both enterprises declare; a hop picker is never a valid hemp machine.
- Throughput never exceeds the machine's published capacity, and a cold room never accepts more cones than its capacity.
