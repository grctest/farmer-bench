# Orchard and berry equipment (equipment)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [apples](../crops/apples.md), [grapes](../crops/grapes.md), [strawberries](../crops/strawberries.md), [raspberries](../crops/raspberries.md), [blueberries](../crops/blueberries.md), [peaches](../crops/peaches.md), [cherries](../crops/cherries.md), [pears](../crops/pears.md), [plums](../crops/plums.md).

## Why Iowa

Iowa has apple orchards, vineyards and wineries, and U-pick or market-farm berry plantings across the state. These are perennial-block enterprises: capital goes in before the first bearing year, pruning and thinning are annual, and harvest is hand-labour heavy. The benchmark already models the blocks but not the equipment that makes them practical.

What the benchmark cannot test today: whether an air-blast sprayer, a packing line or a cold room pays back on ten acres of apples, how bird netting changes a blueberry budget, or why a small U-pick farm owns a picking cart instead of a harvest machine. The crop documents add the blocks; this document adds establishment, care, harvest and packing capital.

## Fit with the current system

- Reuses: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock` and `recordBlockYield`; the block tools `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block` and `record_block_yield`; and `tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS`.
- Also reuses: the pull-type sprayer, mulcher, mower, skid loader forks and grain truck; the flower cooler as the template for a small cold room; and `build_structure` for packing space.
- Genuinely new: orchard and berry machine rows; block-scoped capabilities (`establish_orchard`, `prune_orchard`, `thin_orchard`, `mow_orchard`, `harvest_fruit`, `net_orchard`, `pack_fruit`); a fruit packing line; and a cold-room capacity unit in bins or lugs.
- Closest existing analogue: the pull-type sprayer and the mulcher. Not a relabel: an air-blast sprayer covers a canopy rather than a field, block work is priced per block rather than per acre of annual crop, and harvest is limited by hand labour and bins, not by a combine.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the agronomy it serves.

- Climate: chill hours, dormancy, frost risk at bloom and winter hardiness are already in `PERENNIAL_PROFILES` and are provisional.
- Calendar: establishment in spring, dormant pruning, fruit thinning, netting before ripening, and a short harvest window per cultivar.
- Nutrients and water: drip or micro-irrigation, fertigation, and a sprayer that reaches a canopy.
- Pests and disease: apple scab, fire blight, plum black knot, grape phomopsis, spotted-wing drosophila in berries, and birds.
- Harvest form: hand-picked fruit into bags and bins, berries into flats; machine harvest is a labour aid, not a combine pass.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`):
   - Rows: `orchard_airblast_sprayer` (sprayer, tractor mount, `spray`), `orchard_brush_mower` (mower, `mulch`), `tree_planter` (planter, `plant`), `orchard_pruning_tool_set`, `orchard_ladder_set`, `fruit_picking_bags_and_bins`, `berry_picking_cart`, `berry_bed_shaper`, `trellis_post_driver` (loader, `construct`), `bird_netting_roller`, `fruit_packing_line` (specialist, `construct`), `cider_press` and `grape_crusher_destemmer` (specialist, `construct`).
   - Every row keeps `crop_scope: []`. Orchard ids stay out of the annual crop catalog, so a crop-scope list cannot name them; block applicability is a new field or a capability, not a crop id.
   - All rows `estimate`/`low` provenance; no row enters the starting fleet.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `prune_orchard`, `thin_orchard`, `mow_orchard`, `harvest_fruit`, `net_orchard`, `pack_fruit` and `establish_orchard`.
   - `engine/perennial-blocks.ts`: block actions read installed equipment to reduce owner hours or raise the acreage one action covers; without equipment the current `PERENNIAL_OWNER_HOURS` behaviour is unchanged.
   - `engine/infrastructure-assets.ts`: a fruit cold room with a bin capacity unit, extending the existing cooler capacity gate rather than bypassing it.
   - Tool surface: the existing block tools plus `buy_machine` and `build_structure`; a packing line may add `run_packing_line`. Block mowing and spraying can reuse `mulch` and `spray` work orders on the block field; pruning, thinning and harvest remain direct block actions with owner hours.
3. Calibration stage: capital per bearing acre, hours saved per action, bins per cold room, and pack-out loss against Iowa orchard budgets.

Existing runs stay byte-identical because blocks without equipment keep the current cost and hour path.

## Equipment and facilities

All capacities and prices are `estimate`.

- Air-blast sprayer: 500-1,000 gallon tank with canopy reach, roughly ten to forty acres per day depending on tree size; thousands to tens of thousands.
- Brush mower: row middles, a few acres per hour; hundreds to low thousands. Tree planter: hundreds of trees per day with a crew; low thousands.
- Pruning tool set and ladders: per crew; hundreds to low thousands. Picking bags and bins: a bin holds several hundred pounds of apples; tens to hundreds per bin.
- Berry picking cart and flats: one crew; hundreds. Berry bed shaper: fractions of an acre per hour; low thousands.
- Trellis post driver: hundreds of posts per day; low thousands as an attachment. Bird netting and roller: thousands per acre installed, with netting a recurring replacement cost.
- Fruit packing line: a few hundred bushels per day at the small end; tens of thousands. Cold room: capacity in bins or lugs, low thousands to tens of thousands.
- Cider press and grape crusher-destemmer: small batch, low thousands each.

## Markets and buyers

Equipment is bought from orchard and vineyard suppliers, farm auctions and used dealers; packing lines and cold rooms are often bought used. The enterprises sell fruit through U-pick, farm stands, farmers markets, CSAs, `direct_local` buyers, food hubs, wineries and cideries. Grading and perishability decide whether a packing line is worth owning.

## Economics

The block profiles already carry per-acre establishment, prune and thin costs and bearing yields, all tagged `estimate`. Equipment is additional capital on top of that, so the combined payback must stay inside the run horizon rather than being hidden by one good bearing year. A calibration pass must prove (a) hours saved per block action are within a plausible band, (b) a cold room earns its energy and handling cost through reduced spoilage, and (c) no block can be established and packed profitably in its juvenile years.

## Data requests (external sources needed)

- ISU Extension fruit and viticulture budgets, plus a Midwest orchard production guide.
- USDA NASS Iowa apple, grape and berry acreage and production series.
- Dealer price lists for air-blast sprayers, tree planters, packing lines and cold rooms.
- Pack-out loss and grade standards for Iowa apples, grapes and berries.
- Labour hours per acre for pruning, thinning and picking from an Iowa grower.
- Cold-room temperature, humidity and energy specifications.

Each missing number blocks a calibration claim.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Fuel and logistics]]`
- `[[machinery-labor#Acquisition and auctions]]`
- `[[scheduler#Work orders]]`
- `[[scheduler#Capacity]]`
- `[[marketing-channels#Direct channels]]`

When implemented, update the orchard section with an equipment note and the operations catalog with the new capabilities. Do not edit lat.md before implementation.

## Risks and open questions

- Frost, fire blight and bird damage can erase a year's return regardless of equipment.
- Small blocks underutilise expensive machines; a shared or contracted sprayer may be the honest Iowa model.
- Block ids are not annual crop ids, so a careless `crop_scope` entry would leak orchard equipment into annual planting paths.
- Cold-room capacity units must match the sale unit, or a lot can be stored but never sold.

1. Should block actions require equipment, or only price a discount for it?
2. Is the sprayer a field work order on the block, or a direct block action?
3. Do we generalise the flower cooler into a shared cooler structure, or add a separate fruit cold room?
4. Which berry crops get machine harvest aids versus hand picking only?
5. Should a packing line be owned, shared, or custom-hired?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A prune action with the tool set installed costs fewer owner hours than one without, and never exceeds the daily owner cap.
- A cold room cannot accept more bins than its capacity, and a stored lot cannot be relabelled into a different sale unit.
- Netting reduces bird loss on a blueberry block within its published band.
- Orchard equipment never appears as a valid machine for an annual crop order.
