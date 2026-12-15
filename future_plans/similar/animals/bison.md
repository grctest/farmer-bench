# Bison (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [small-ruminant-and-bison-handling-equipment.md](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md).

## Why Iowa

Bison ranches operate across Iowa on tallgrass pasture, prairie remnants and reconstructed prairie, selling grass-fed meat directly and through auctions and processors. Herds are small and land-hungry compared with cattle, and the enterprise is usually a side business on a working farm rather than an integrator contract. It belongs in the benchmark because it reuses the cattle grazing and processing seams under very different handling, fencing and herd-growth assumptions, and because direct-to-consumer carcass marketing is a real Iowa revenue path.

What the benchmark cannot test today: a bovine that cannot be handled like a cow, a herd that grows much more slowly than beef, and meat sold as quarters and cuts rather than as a live calf or graded carcass.

## Fit with the current system

- Reuses herd state, health, welfare, feed reserves, breeding, mortality and withdrawal settlement (`engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/livestock-constants.ts`, `engine/livestock-breeding.ts`) and `[[livestock#Herds]]`.
- Reuses pasture and paddock management (`engine/grazing.ts`, `engine/housing-grazing.ts`), including stocking density, rest days and overstocking penalties.
- Reuses the beef breeding and calving seams, the auction and processor paths (`engine/livestock-processing.ts`), and the graded-carcass sale path in `tools/livestock/registry-livestock-sales.ts`.
- Genuinely new: a bison id in `ANIMAL_IDS` (`catalog/schemas.ts`), housing and buy-side caps, bison meat and cull products, bison genetics, a slow-growth herd profile, and a handling/fencing requirement stricter than any existing species.

Closest analogue: beef cow-calf. It is not a relabel because bison are seasonal breeders with later maturity and lower conception and weaning rates (`estimate`), dangerous handling, and a market that is mostly direct meat rather than calf sales.

## Husbandry requirements

- Housing and space: perimeter fencing well above standard cattle height (`estimate`), woven or high-tensile wire with sturdy posts, internal paddocks, and a corral with a round pen, alley and hydraulic squeeze chute. Shelter and windbreak matter in Iowa winters. Bulls are kept separately and handled only from behind solid structure.
- Feed and water: grass and legume pasture in season, hay in winter, mineral supplement, and water troughs with freeze protection. Bison are efficient grazers but still need stored forage for a Central-Iowa winter.
- Breeding: seasonal late-summer breeding and spring calving, one calf per cow per year at best, cows maturing later than beef heifers (`estimate`). Bulls cover a group of females, and weaning is a major handling event.
- Health and husbandry: brucellosis and tuberculosis surveillance history, malignant catarrhal fever, internal parasites, foot and leg injuries, and capture stress. Reportable-disease and movement rules mirror the cattle rules already modelled. There is no routine milking and no dairy path.
- Labour: fence checks, winter hay feeding, low-stress gathering, vet work and load-out. Handling is the bottleneck and needs trained helpers.
- Manure and bedding: mostly distributed on pasture; corral and handling-area manure is scraped and stored like feedlot manure.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `bison` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: bison row with feed ids, cycle, products, daily feed/water/manure and `estimate` provenance.
   - `catalog/data/products/livestock.json`: `bison-meat`, `bison-calf`, `cull-bison` and `bison-hide` products with provisional anchors.
   - `catalog/data/products/feed.json`: bison mineral or finishing ration, reusing hay and cattle grain where they fit.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if the chain is species-keyed.
   - `catalog/data/genetics/genetics.json`: bison sire and dam rows with growth and calving-ease traits.
   - Manure facility row for a bison corral in the animals catalog.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.bison` and slow-growth constants.
   - Buy-side caps in `tools/livestock/registry-livestock-sales.ts` (`HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`), product-to-species mapping in `speciesForLivestockProduct`, and `breedingSpeciesForHerd` for gestation.
   - `engine/housing-grazing.ts`: `AU_PER_HEAD_BY_SPECIES.bison` and `SUSTAINABLE_AU_PER_HA.bison`.
   - `engine/housing.ts`: a bison corral housing kind or a handling-level field in `HOUSING_KINDS`, plus a fence-condition invariant.
   - `engine/livestock-breeding.ts` or `engine/livestock-growth.ts`: later first calving, lower conception and weaning rates, longer finishing.
   - Carcass marketing through `send_to_processing` and the direct sale path.
3. Calibration stage: conception and weaning rates, market weight, hanging yield and price bands against Iowa bison references.

Existing runs stay byte-identical because the species is absent from the opening farm and no default herd references it.

## Equipment and facilities

- High-tensile fencing, gates, corral panels, round pen, alley and hydraulic chute sized for bison; a heavy-duty trailer.
- Hay equipment (tractor, baler, loader) reused from the existing machinery catalog; water troughs with heaters.
- Processing access: USDA-inspected processor, cold storage, freezer and vacuum packing for direct sales; hide handling.
- Scale and handling flags.

Details and planned catalog rows: [small-ruminant-and-bison-handling-equipment.md](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md).

## Markets and buyers

- Direct freezer trade: quarters, cuts, ground meat and jerky.
- USDA-inspected processors for slaughter and fabrication.
- Live bison auctions and private herd sales for breeding stock.
- Restaurants, grocery and specialty distributors.
- Hide, skull and byproduct buyers.
- Agritourism and ranch tours as a secondary channel.

Perishability: frozen meat stores well but ties up cash; processing slots and fall hunting-season demand drive timing.

## Economics

Provisional only (`estimate`): fence and handling capital, stocking rate, weaning rate, market weight, hanging yield, meat price premium and auction spread. All values need a calibration pass against USDA NASS bison inventory, Iowa processor terms, auction reports and ISU Extension beef-budget analogues. Success criterion: modelled direct-meat returns beat auction returns after processing and storage costs in most years, but the herd grows slowly enough that the enterprise cannot be treated as a fast cash machine.

## Data requests (external sources needed)

- USDA NASS bison inventory and value series for Iowa and the nation.
- National Bison Association auction or price reports.
- Iowa USDA-inspected processor capacity, fees and cut-and-wrap terms.
- ISU Extension beef enterprise budgets adjusted for bison stocking rates.
- Fence and handling-facility costs for high-tensile bison fencing.
- Conception, weaning and calving references from a bison breed association or extension specialist.
- Brucellosis and tuberculosis surveillance rules for Iowa bison herds.

Each missing number blocks a calibration claim; without them this stays a proposal with provisional anchors only.

## lat.md call-outs

Existing:

- `[[livestock#Herds]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Genetics and breeding]]`
- `[[livestock-systems#Disease and health]]`
- `[[livestock-systems#Movement, processing, and reportables]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`
- `[[environmental-systems#Manure management]]`
- `[[marketing-channels#Direct channels]]`

When implemented, update those sections and add a bison note covering fencing, handling and the slow herd-growth profile. Do not add it to lat.md before implementation.

## Risks and open questions

- Bison escape and injure people; the benchmark must model real handling risk.
- The market is thin, and a single processor closure can trap the herd.
- Slow reproduction means a mistake takes years to recover from.
- Public data on Iowa bison is scarce, so calibration may be weak.
- Animal welfare during handling and transport is a real constraint.

1. Is the Iowa model mostly direct freezer trade, or auction and processor sales?
2. Should bison reuse the beef gestation model or get its own breeding-species tag with later maturity?
3. Does the handling requirement become a housing kind, an equipment prerequisite, or a work-order skill gate?
4. How is a carcass sold: through `graded-carcass`, a new bison product, or a direct finished-good register?

## Acceptance ideas

- Adding the bison catalog rows leaves every existing opening and golden run byte-identical.
- A bison herd cannot exceed its housing cap through a tool argument.
- Handling without the corral and chute raises injury or escape risk.
- A herd grows slower than an equivalent beef herd over the same seeded run.
- Direct meat sales beat auction proceeds only after processing and storage costs are paid.
- Fencing, conception and weaning invariants hold across a 200-seed sweep.
