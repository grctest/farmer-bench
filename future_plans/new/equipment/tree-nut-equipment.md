# Tree-nut equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [tree-nuts.md](../crops/tree-nuts.md) (the enterprise this serves), [apples.md](../../similar/crops/apples.md) (perennial block patterns).

## Why Iowa

Iowa has native and planted nut trees: black walnut is widespread, hazelnut grows as native beaked hazelnut and hybrid plantings, heartnut is grown on a small scale, and Chinese chestnut types are planted where site and space allow. Pecan reaches southern Iowa at the margin of its range. Small growers sell in shell or as kernels at farmers markets, to bakeries and directly. The crop document adds the block and the mast; this document adds the sweepers, hullers, dryers, crackers and sorters that turn a wet, husked nut into a storable kernel.

What the benchmark cannot test today: whether a huller and dryer pay back on a few acres, how crack-out changes the value of a walnut crop, or why a hazelnut grower sells in shell while a chestnut grower must process.

## Fit with the current system

- Reuses: `catalog/equipment.ts#MachineSchema` and the machine row shape in `catalog/data/equipment.json`; `utility_tractor_75`, `skid_loader` with bucket and forks, `mulcher`, `grain_truck_25t`; `engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL`; `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `engine/storage-logistics.ts#storageAirForDay`; `engine/value-added-processing.ts#PROCESSING_LINES`, `#buildProcessingLine`, `#processValueAddedBatch`.
- Genuinely new: a nut sweeper, nut harvester, huller and washer, forced-air dryer, cracker, sheller, gravity separator, kernel sorter, vacuum sealer and a kernel cold room. Capabilities `sweep_nuts`, `harvest_nuts`, `hull_nuts`, `dry_nuts`, `crack_nuts`, `shell_nuts`, `sort_kernels`, `package_kernels`.
- Closest existing analogue: a combine header for the sweep and a seed cleaner for the sorter. Not a relabel: nuts are gathered off the ground in a husk, hulled and washed, dried to a safe moisture before storage, and valued on kernel crack-out rather than grain weight.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Ground and climate: deep, well-drained loam; late spring frost threatens young nuts; walnut and pecan want better ground than hazelnut.
- Calendar: plant in spring, mow strips through the juvenile years, sweep and gather nuts in fall after they drop, and process before storage.
- Machine work: sweep and pick up, hull and wash, dry, crack, shell, sort and package; the processing line runs after harvest.
- Pests and hazards: eastern filbert blight, chestnut blight, walnut husk fly and squirrels; huller and cracker pinch points are the shop hazards.
- Harvest form: in-shell sale for some hazelnut, kernel sale for walnut and chestnut; drying and grade decide shelf life.

## Implementation proposal

1. Data-only stage: rows in `catalog/data/equipment.json` for `nut_sweeper` (specialist, tractor mount, `sweep_nuts`), `nut_harvester` (specialist, tractor mount, `harvest_nuts`), `nut_huller_washer` (specialist, `hull_nuts`), `nut_dryer` (specialist, `dry_nuts`), `nut_cracker` (specialist, `crack_nuts`), `nut_sheller` (specialist, `shell_nuts`), `kernel_gravity_separator` (specialist, `sort_kernels`), `kernel_sealer` (specialist, `package_kernels`) and a kernel cold room as a structure. Every row fills the MachineSchema fields (`id`, `name`, `kind`, `tier`, `mount`, `required_power_hp`, `working_width_m`, `acres_per_hour`, purchase/used/lease prices, `capabilities`, `crop_scope`, `provenance`, `lead_time_days`); `crop_scope` stays `[]` because nut block ids are not annual crop ids; all rows are `estimate`/low and none enters `starting_fleet`.
2. Mechanics stage: add the new operations to `catalog/equipment.ts#EQUIPMENT_OPERATIONS`; bind sweeping and pickup to the bound machine's own capabilities and `required_power_hp` through `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; let `engine/tree-nut-enterprise.ts` (proposed in the crop document) read installed equipment to gate hulling, drying, cracking and sorting. Tool surface: `buy_machine`, field work orders for mowing and nut pickup, and `manage_tree_nuts` for hull, dry, crack, grade and sell; kernel packaging reuses the processing line. Costs come from catalog prices, fuel via `machineFuelBurnL`, wear via `applyMachineWear`, and implement fouling via `tools/registry/machinery-logistics.ts#implementFoulingPct`.
3. Calibration stage: pickup efficiency, hull and dry losses, crack-out, kernel grade out-turn, throughput and hours per acre against Iowa and Midwest references.

Existing runs stay byte-identical because no starting machine carries these capabilities, no opening farm has a nut block, and the processing actions are absent from old saves.

## Equipment and facilities

All capacities and prices are `estimate`.

- Nut sweeper and harvester: fractions of an acre per hour depending on ground and litter; thousands to tens of thousands.
- Huller and washer: hundreds of pounds of in-shell nuts per hour; low thousands to tens of thousands.
- Forced-air dryer: a few hundred pounds per batch; thousands. Moisture and temperature are the key controls.
- Cracker and sheller: tens to hundreds of pounds of kernels per hour; thousands to tens of thousands.
- Gravity separator and kernel sorter: hundreds of pounds per hour; thousands each. Vacuum sealer: tens of packs per minute; low thousands.
- Kernel cold room: capacity in pounds or totes, low thousands to tens of thousands.
- Facilities: a processing shed with wash water and dust control, dry storage, and a cold room.

## Markets and buyers

Equipment comes from nut and food-processing suppliers, used food-equipment dealers and auctions; crackers and sorters are often bought used. The enterprise sells in shell at farmers markets and to bakeries and restaurants, kernels to food processors, and seedlings for agroforestry. Walnut timber is a separate market and stays out of scope unless valued explicitly.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Processing line capital | no anchor | `estimate` | Per row, new and used |
| Crack-out and kernel recovery | no anchor | `estimate` | Species dependent |
| Hours saved and throughput | no anchor | `estimate` | Per pound |

A calibration pass must prove crack-out, throughput and prices inside sourced bands, and that a huller, dryer and cracker pay back only with a plausible bearing acreage. A mast year must not turn the line into risk-free money.

## Data requests (external sources needed)

- Iowa grower records for nut harvest, hulling, drying, crack-out and prices; USDA NASS tree-nut statistics do not report Iowa specifically.
- Dealer and auction prices for sweepers, hullers, dryers, crackers, shellers and sorters.
- Safe moisture specifications for walnut, hazelnut and chestnut, and kernel shelf life under cold storage.
- Processor and bakery contract terms for in-shell and kernel lots.

Each missing number blocks a calibration claim and keeps every row `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[scheduler#Work orders]]`

When implemented, update the operations catalog with the new capabilities and add a nut processing note to the value-added processing section. Do not edit lat.md before implementation.

## Risks and open questions

- Mast years make capital utilisation uneven, and a wet harvest can mould before drying.
- Aflatoxin risk if drying fails; a thin kernel market can strand a processing line.
- Wildlife loss happens before the sweeper ever runs.

1. Is the nut harvester one machine or a sweeper plus a pickup attachment?
2. Which species is first, and does hazelnut sell in shell before kernels?
3. Is cracking a machine row or a processing line profile?
4. Is the cold room the existing cooler structure with a new capacity unit?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- Wet nuts cannot be stored as dry, and kernel mass never exceeds in-shell mass times the crack-out ceiling.
- Throughput never exceeds the machine's published capacity, and a sorter cannot relabel a lower grade as a higher one.
- Nut equipment never appears as a valid machine for an annual crop order.
