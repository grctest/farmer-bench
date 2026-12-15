# Native-seed equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [native-seed-and-biomass.md](../crops/native-seed-and-biomass.md) (the enterprise this serves), [grass-hay.md](../../similar/crops/grass-hay.md) (forage patterns).

## Why Iowa

Iowa native seed growers produce big bluestem, little bluestem, Indian grass, switchgrass, Canada wild rye, sideoats grama and prairie wildflowers for conservation plantings, roadside and pollinator projects, rain gardens and restoration. Others bale switchgrass and prairie grass for biomass, bedding and erosion control. The crop document adds the stand and the seed lot; this document adds the drill, the seed-head harvest attachment, the cleaner and the bagging line that turn a prairie into a marketable lot.

What the benchmark cannot test today: whether a native seed drill pays for itself against broadcast seeding, how much a seed-head attachment changes combine loss, or what a cleaning and germination line costs before the first lot can be sold.

## Fit with the current system

- Reuses: `catalog/equipment.ts#MachineSchema` and the machine row shape in `catalog/data/equipment.json`; `utility_tractor_75`, `row_crop_tractor_150`, `combine_class7`, `combine_class9`, `grain_header_20ft`, `baler_hay_equipment`, `forage_cutter`, `grain_truck_25t`; `engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL`; `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `engine/forage.ts#beginForageCut`, `#baleForage`.
- Genuinely new: a no-till native seed drill with small-seed boxes; a seed-head combine attachment with a brush reel; a swather; a debearder; an air-screen cleaner; a seed scale and bagger; a germination bench; and a biomass round baler. Capabilities `drill_native_seed`, `harvest_seed_heads`, `swath_seed`, `debeard_seed`, `clean_seed`, `bag_seed`, `bale_biomass`.
- Closest existing analogue: the 8-row planter plus the grain header and the hay baler. Not a relabel: native seed is tiny, fluffy and shatters, so the drill meters it differently, the header captures seed heads rather than grain, and the lot is graded on germination and purity rather than test weight.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Ground and climate: prairie species suit Iowa soils and drought; wet-prairie species need wet ground. Native stands are long-lived and low input.
- Calendar: dormant seeding in late fall or early spring, mowing through establishment, seed harvest in summer and fall, and biomass cutting after dormancy.
- Machine work: drill seed into residue, mow weeds, combine or swath seed heads, dry and debeard, clean and bag; or mow, rake and bale biomass.
- Pests and hazards: weed competition, seed shatter, insects, voles and fire management. Cleaner dust and rotating screens are the shop hazards.
- Harvest form: seed is sold by pure live seed, not bulk weight; biomass is sold by the bale.

## Implementation proposal

1. Data-only stage: rows in `catalog/data/equipment.json` for `native_seed_drill` (planter, tractor mount, `required_power_hp` around the 75 hp class, `drill_native_seed`), `seed_head_header` (header, combine mount, `harvest_seed_heads`), `native_swather` (mower, tractor mount, `swath_seed`), `debearder` (specialist, `debeard_seed`), `air_screen_cleaner` (specialist, `clean_seed`), `seed_scale_bagger` (specialist, `bag_seed`), `germination_bench` (specialist, `construct`) and `biomass_round_baler` (baler, tractor mount, `bale_biomass`). Every row fills the MachineSchema fields (`id`, `name`, `kind`, `tier`, `mount`, `required_power_hp`, `working_width_m`, `acres_per_hour`, purchase/used/lease prices, `capabilities`, `crop_scope`, `provenance`, `lead_time_days`); `crop_scope` names native species only once they are canonical crop ids, otherwise stays `[]`; all rows are `estimate`/low and none enters `starting_fleet`.
2. Mechanics stage: add the new operations to `catalog/equipment.ts#EQUIPMENT_OPERATIONS`; bind drilling and harvest to the bound machine's own capabilities, attachment and `required_power_hp` through `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; let `engine/native-seed-enterprise.ts` (proposed in the crop document) read installed equipment to gate cleaning, debearding and bagging. Tool surface: `buy_machine`, field work orders for drilling, mowing, seed harvest and baling, and `manage_native_seed` for clean, grade and bag. Costs come from catalog prices, fuel via `machineFuelBurnL`, wear via `applyMachineWear`, and implement fouling via `tools/registry/machinery-logistics.ts#implementFoulingPct`.
3. Calibration stage: drilling rate and establishment, seed-head capture loss, cleaning recovery, germination test cost, bales per acre and hours per acre against Iowa and Midwest references.

Existing runs stay byte-identical because no starting machine carries these capabilities, no opening farm has a native stand, and the processing actions are absent from old saves.

## Equipment and facilities

All capacities and prices are `estimate`.

- Native seed drill: several to tens of acres per day depending on seed mix; thousands to tens of thousands.
- Seed-head header: a few acres per day on seed stands; thousands. Swather: tens of acres per day; thousands.
- Debearder: a tonne or two of raw seed per hour at the small end; thousands.
- Air-screen cleaner: hundreds of pounds per hour by screen setup; thousands to tens of thousands. Scale and bagger: hundreds of bags per day; low thousands.
- Germination bench: hundreds of samples per season; low thousands. Biomass round baler: hundreds of bales per day; tens of thousands.
- Facilities: a seed barn with dry storage, a cleaning room with dust control, a germination room and bale storage.

## Markets and buyers

Equipment comes from agricultural dealers, conservation-equipment suppliers and auctions; cleaners and germination benches are often bought used or shared with a seed company. The enterprise sells to native seed companies and nurseries, conservation districts, USDA conservation programs, roadside and pollinator projects, landscape contractors, utilities and biomass buyers. Grading and origin requirements decide whether a cleaner is worth owning.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Drill and header capital | no anchor | `estimate` | Per row, new and used |
| Cleaning recovery and throughput | no anchor | `estimate` | Species dependent |
| Bales per acre and bale value | no anchor | `estimate` | Biomass side |

A calibration pass must prove drilling and cleaning throughput, establishment, seed yield and prices inside sourced bands, and that a cleaning line pays back only with a plausible contracted acreage. Conservation payments must not make establishment risk-free.

## Data requests (external sources needed)

- ISU Extension prairie establishment and native seed production guidance.
- Native seed company contract terms and prices by species, and USDA conservation payment rates.
- Dealer prices for no-till native drills, seed-head attachments, cleaners, debearders and germination benches.
- Cleaning recovery, germination test cost, bale weight and biomass price from Iowa growers.

Each missing number blocks a calibration claim and keeps every row `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Forage enterprise]]`
- `[[marketing-channels#Ecosystem markets]]`
- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[machinery-labor#Contractor capacity]]`
- `[[scheduler#Work orders]]`
- `[[crop-operations#Hauling and storage]]`

When implemented, update the operations catalog with the new capabilities and add a native seed note to the forage section. Do not edit lat.md before implementation.

## Risks and open questions

- Establishment can fail in a weedy year; seed shatters quickly and a wet harvest can mould.
- Cleaning recovery and germination can reject a lot after all the field work is spent.
- Biomass markets are thin and transport-heavy, and a specialised drill may be underused.

1. Is the seed-head attachment a header machine or a combine configuration option?
2. Is the cleaner owned, shared or custom-operated?
3. Are native species canonical crop ids, or does the drill stay block-scoped with an empty `crop_scope`?
4. Is biomass baling one enterprise action or a normal forage work order?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A native stand cannot be drilled or harvested with a machine that lacks the matching capability.
- Cleaned seed mass is less than raw mass, bagged mass reconciles to cleaned mass, and a lot below the germination threshold is refused or discounted.
- The seed-head header is invalid on a corn or soybean field, and a grain header is invalid on a native seed stand.
