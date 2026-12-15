# Pheasants (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Why Iowa

The ring-necked pheasant is Iowa's best-known upland game bird, and Iowa game-bird farms raise pheasants for licensed hunting preserves, dog training and meat sales. Hatcheries sell chicks and hatching eggs, preserves buy released birds through the fall and winter season, and small producers sell dressed pheasants and feathers directly. The enterprise is modest in scale but genuinely Iowan, and it exercises a seasonal, live-bird market that the current poultry lifecycle does not model.

What the benchmark cannot test today: a bird raised mainly for release rather than slaughter, a demand curve tied to the hunting season, and tall flight-pen housing.

## Fit with the current system

- Reuses the poultry lifecycle in `engine/poultry.ts` (`registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `advanceHatcheryNight`) and `[[livestock#Poultry lifecycle and hatchery]]`.
- Reuses herd state, health, welfare, housing, feed reserves, withdrawal and mortality settlement (`engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/housing.ts`, `engine/livestock-constants.ts`).
- Reuses the species chores `check_brooder`, `manage_litter`, `collect_eggs` and `mortality_pickup` (`engine/species-husbandry.ts`).
- Reuses the brooder and pen housing kinds and the poultry HPAI night draw.
- Genuinely new: a pheasant id in `ANIMAL_IDS` (`catalog/schemas.ts`), housing and buy-side caps, pheasant meat and live-bird products, a pheasant genetics entry, flight-pen space requirements, and a preserve-stocking channel with seasonal demand.

Closest analogue: broilers for grow-out, but the product is often a live bird delivered to a preserve. It is not a relabel because of the flight pens, release timing and hunting-season market.

## Husbandry requirements

- Housing and space: brooder pens for chicks, then flight pens with tall netting (`estimate`) and cover so birds exercise and keep feathers intact. Preserve birds are held until release. Predator and escape control matter at every stage.
- Feed and water: game-bird starter, grower and holding rations, plus grit and minerals. Feed is the main cost; water must stay clean and unfrozen in release season.
- Breeding: incubation is roughly three and a half weeks (`estimate`), and birds are released at about sixteen to twenty weeks (`estimate`). Breeder flocks produce hatching eggs in spring.
- Health and husbandry: coccidiosis, Marek's disease, cannibalism, feather pecking and HPAI exposure. Reportable-disease and premises rules mirror the poultry rules already modelled.
- Labour: daily feeding and checking, net repairs, catching and crating, release deliveries, processing of meat birds.
- Manure and bedding: small volume under pens and shelters; a modest manure credit.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `pheasant` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: pheasant row with feed ids, cycle, products, daily feed/water/manure and `estimate` provenance.
   - `catalog/data/products/livestock.json`: `pheasant-meat`, `pheasant-chick`, `pheasant-eggs` and `pheasant-live` products with provisional anchors.
   - `catalog/data/products/feed.json`: pheasant starter, grower and holding rations.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if the chain is species-keyed.
   - `catalog/data/genetics/genetics.json`: pheasant sire and dam reference rows.
   - Manure facility row for a pheasant flight pen in the animals catalog.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.pheasant` and grow-out constants.
   - Buy-side caps in `tools/livestock/registry-livestock-sales.ts` (`HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`) and product-to-species mapping in `speciesForLivestockProduct`.
   - `engine/species-husbandry.ts`: pheasant detail mapping and chores.
   - `engine/poultry.ts` and `PoultryBatchState.kind`: a pheasant batch kind or a per-species duration table.
   - A preserve-stocking sale path with a seasonal window, and a hunting-season demand multiplier on live-bird and meat prices.
   - `engine/housing.ts`: a flight-pen housing kind if the existing pen capacity cannot express the space requirement.
3. Calibration stage: hatch rate, release survival, feed conversion, live-bird price, meat price and seasonal demand against Iowa references.

Existing runs stay byte-identical because the species is absent from the opening farm and no default herd references it.

## Equipment and facilities

- Incubator, brooder, heat, flight pens with netting and cover, feeders and waterers.
- Crates and a trailer for preserve deliveries.
- Processing equipment for meat birds (cone, scalder, plucker, cooler) or a custom-exempt processor.
- Net repair tools and predator controls.

Details and planned catalog rows: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Markets and buyers

- Licensed Iowa hunting preserves and dog-training operations for live birds.
- Restaurants, grocery and direct freezer trade for meat.
- Hatcheries and breeders for chicks and hatching eggs.
- Feather and craft buyers.
- 4-H and show sales.

Perishability: live birds must be delivered on schedule; meat is short-lived. Demand peaks in the fall hunting season and falls off in spring.

## Economics

Provisional only (`estimate`): chick cost, feed conversion, release survival, live-bird price, meat price and seasonal demand. All values need a calibration pass against USDA NASS poultry or game-bird data, Iowa DNR preserve records, hatchery price sheets and ISU Extension budgets. Success criterion: preserve deliveries carry a premium over meat sales, and a poor release season cannot be farmed as risk-free money.

## Data requests (external sources needed)

- USDA NASS game-bird or pheasant production data, where published.
- Iowa DNR licensed shooting-preserve rules, season dates and stocking requirements.
- Hatchery prices for pheasant chicks and hatching eggs.
- ISU Extension game-bird or small poultry budget.
- Feed formulations and prices.
- HPAI response rules for pheasant premises (IDALS, USDA APHIS).
- Preserve buyer terms and typical release volumes.

Each missing number blocks a calibration claim; without them this stays a proposal with provisional anchors only.

## lat.md call-outs

Existing:

- `[[livestock#Poultry lifecycle and hatchery]]`
- `[[livestock#Herds]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Disease and health]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`
- `[[community-welfare#Animal care]]`

When implemented, update those sections and add a pheasant note covering flight pens, preserve stocking and seasonal demand. Do not add it to lat.md before implementation.

## Risks and open questions

- HPAI and disease can wipe out a pen flock.
- Preserve demand depends on hunting seasons and licence rules.
- Feather pecking and cannibalism are welfare issues in confinement.
- Data on Iowa pheasant farming is thin.

1. Is the primary Iowa model live-bird stocking, meat, or both?
2. Should preserve stocking reuse the live auction path or need a new buyer type?
3. Does the flight pen become a housing kind, or just a higher space requirement on the pen kind?
4. Is demand a calendar multiplier or a curve with weather-driven hunting success?

## Acceptance ideas

- Adding the pheasant catalog rows leaves every existing opening and golden run byte-identical.
- A pheasant batch cannot exceed its housing cap through a tool argument.
- Live-bird deliveries are refused outside the preserve season.
- A flight pen cannot be represented as a standard brooder pen without a welfare penalty.
- Release survival and feed conversion invariants hold across a 200-seed sweep.
