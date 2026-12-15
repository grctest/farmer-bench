# Quail (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Why Iowa

Quail are raised in Iowa by game-bird farms, hunting preserves and 4-H families. Commercial coturnix quail supply meat and eggs, while bobwhite quail are raised and released for preserves and dog training. Hatcheries ship chicks and hatching eggs, and small producers sell dressed birds and eggs directly. The enterprise is small, but it is Iowa-relevant and it stresses the poultry lifecycle in a way layers and broilers do not: an extremely short generation time and a live-bird stocking channel.

What the benchmark cannot test today: a poultry batch that turns over in weeks rather than months, very small housing units, and a sale channel where the buyer is a hunting preserve rather than a processor.

## Fit with the current system

- Reuses the poultry lifecycle in `engine/poultry.ts` (`registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `advanceHatcheryNight`) and `[[livestock#Poultry lifecycle and hatchery]]`.
- Reuses herd state, health, welfare, housing, feed reserves, withdrawal and mortality settlement (`engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/housing.ts`, `engine/livestock-constants.ts`).
- Reuses the species chores `check_brooder`, `manage_litter`, `collect_eggs` and `mortality_pickup` (`engine/species-husbandry.ts`).
- Reuses the brooder and pen housing kinds and the poultry HPAI night draw.
- Genuinely new: a quail id in `ANIMAL_IDS` (`catalog/schemas.ts`), a small housing cap, quail meat, egg and live-bird products, a quail genetics entry, short incubation and grow-out durations, and a preserve-stocking sale channel for live birds.

Closest analogue: broilers. It is not a relabel because the cycle is far shorter, the housing is much smaller, the birds can be sold live to preserves, and egg and meat production share the same flock.

## Husbandry requirements

- Housing and space: small brooder pens with heat, then grow-out or layer pens with fine-mesh wire (`estimate`) to stop escapes and predators. Preserve birds need flight pens or covered release pens. Density is high relative to floor area, and ventilation matters.
- Feed and water: high-protein starter and grower rations, layer ration for breeders, grit and minerals. Water in shallow troughs or nipple lines; chicks drown easily.
- Breeding: incubation is roughly eighteen days and birds mature in about six weeks (`estimate`); breeders lay most of the year under light. Small breeder groups, with eggs set in batches.
- Health and husbandry: coccidiosis, ulcerative enteritis, cannibalism, feather loss and HPAI exposure. Reportable-disease and premises rules mirror the poultry rules already modelled.
- Labour: daily feed, water and mortality checks; frequent batch setting; catching and processing small birds; preserve deliveries in season.
- Manure and bedding: small volume; litter is a modest manure credit.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `quail` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: quail row with feed ids, cycle, products, daily feed/water/manure and `estimate` provenance.
   - `catalog/data/products/livestock.json`: `quail-meat`, `quail-eggs`, `quail-chick` and `quail-live` products with provisional anchors.
   - `catalog/data/products/feed.json`: quail starter, grower and layer rations.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if the chain is species-keyed.
   - `catalog/data/genetics/genetics.json`: quail sire and dam reference rows.
   - Manure facility row for a quail house in the animals catalog.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.quail` and short cycle constants.
   - Buy-side caps in `tools/livestock/registry-livestock-sales.ts` (`HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`) and product-to-species mapping in `speciesForLivestockProduct`.
   - `engine/species-husbandry.ts`: quail detail mapping and chores.
   - `engine/poultry.ts` and `PoultryBatchState.kind`: a quail batch kind or a duration table keyed by species, and a higher practical batch limit than `MAX_POULTRY_BATCHES` allows at this turnover.
   - A preserve-stocking sale path that moves live birds to a buyer instead of a processor.
3. Calibration stage: hatch rate, mortality, feed conversion, market weight, egg output and price bands against Iowa references.

Existing runs stay byte-identical because the species is absent from the opening farm and no default herd references it.

## Equipment and facilities

- Incubator, brooder, heat lamps, small pens and flight pens with fine mesh.
- Feeders, waterers and a scale.
- Small-bird processing: killing cone, scalder, plucker, cooler or a custom-exempt processor.
- Crates for live-bird deliveries to preserves.

Details and planned catalog rows: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Markets and buyers

- Licensed hunting preserves and dog-training operations for live birds.
- Hatcheries and breeders for hatching eggs and chicks.
- Restaurants, farmers markets and direct freezer trade for meat and eggs.
- USDA-inspected or custom-exempt processors.
- 4-H and show sales.

Perishability: meat and eggs are short-lived; live-bird demand is seasonal around the hunting season.

## Economics

Provisional only (`estimate`): chick cost, feed conversion, hatch rate, mortality, market weight, egg output, preserve bird price and processor price. All values need a calibration pass against USDA NASS quail or game-bird data, Iowa preserve stocking terms, hatchery price sheets and ISU Extension poultry budgets. Success criterion: the short cycle cannot be farmed as risk-free money, and preserve-stocking premiums cover the extra handling and mortality.

## Data requests (external sources needed)

- USDA NASS quail or game-bird production and price data, where published.
- Iowa DNR licensed shooting-preserve rules and stocking requirements.
- Hatchery prices for quail chicks and hatching eggs.
- ISU Extension small poultry or game-bird budget.
- Feed ration formulations and prices.
- HPAI response rules for quail premises (IDALS, USDA APHIS).
- Typical preserve buyer terms and season lengths.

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

When implemented, update those sections and add a quail note covering the short cycle and preserve stocking. Do not add it to lat.md before implementation.

## Risks and open questions

- HPAI and other disease can wipe out a dense flock quickly.
- Preserve demand is seasonal and depends on hunting licence rules.
- Cannibalism and stress are real welfare issues at high density.
- Thin data makes calibration uncertain.

1. Is the Iowa model meat and eggs, live-bird preserve stocking, or both?
2. Should quail share the broiler batch kind with shorter durations, or get its own kind?
3. Does preserve stocking need a new sale channel, or can it reuse the live auction path with a buyer type?
4. Should bobwhite preserve birds and coturnix meat birds be separate breeds or one generic quail?

## Acceptance ideas

- Adding the quail catalog rows leaves every existing opening and golden run byte-identical.
- A quail batch cannot exceed its housing cap through a tool argument.
- A quail cycle completes in weeks, and the batch limit does not silently block normal turnover.
- Live-bird delivery to a preserve is refused outside the season or without a licence.
- Hatch rate and mortality invariants hold across a 200-seed sweep.
