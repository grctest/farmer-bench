# Geese (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Why Iowa

Geese in Iowa are a small-farm and acreage enterprise, not an integrator sector. Flocks are kept for weed control in orchards, vineyards, strawberry patches and market-garden rows, for eggs and holiday meat, and for feathers. Iowa hatcheries ship goslings in spring, 4-H and open-class poultry shows include geese, and meat and eggs move through farmers markets, freezer trade and direct sales to bakers and restaurants. The scale is modest, but the enterprise earns a document because it is the poultry species that actually grazes and because it exercises a byproduct path with real welfare constraints.

What the benchmark cannot test today: a poultry species whose feed is mostly pasture in season, a strongly seasonal layer, a weeding role that interacts with crop and orchard zones, and a feather/down byproduct that must obey welfare rules.

## Fit with the current system

- Reuses the poultry lifecycle in `engine/poultry.ts` (`registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `advanceHatcheryNight`, `advanceLayerProgramNight`, `collectableEggUnits`) and `[[livestock#Poultry lifecycle and hatchery]]`.
- Reuses herd state, health, welfare, housing, feed reserves, withdrawal and mortality settlement (`engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/housing.ts`, `engine/livestock-constants.ts`).
- Reuses pasture and paddock mechanics for the grazing role (`engine/grazing.ts`, `engine/housing-grazing.ts`), including `AU_PER_HEAD_BY_SPECIES` and `SUSTAINABLE_AU_PER_HA`.
- Reuses the species chores `check_brooder`, `manage_litter` and `collect_eggs` (`engine/species-husbandry.ts`).
- Genuinely new: a goose id in `ANIMAL_IDS` (`catalog/schemas.ts`), housing and buy-side caps, goose meat, egg, down and gosling products, a goose genetics entry, a seasonal lay curve, a weeding work order tied to a paddock or orchard block, and a feather harvest action gated on molt and welfare.

Closest analogue: layers for eggs and broilers for meat. It is not a relabel because geese graze forage, live for years, lay seasonally, and produce a welfare-sensitive feather byproduct that neither existing species models.

## Husbandry requirements

- Housing and space: a brooder for goslings, then open-sided shelter with pasture access. Geese need only low fencing for containment but strong night predator protection; fox, coyote and raptors are the losses an Iowa flock actually faces. Weeding flocks move with temporary electric netting around orchard or crop rows.
- Feed and water: grass supplies much of the intake in the growing season (`estimate`), supplemented with grower and layer rations, grit and minerals. Winter feed is ration plus hay. Bowl or nipple waterers keep bedding dry better than open ponds, which bring botulism risk.
- Breeding: seasonal spring layers driven by long days, roughly one gander to a small group of geese (`estimate`). Incubation is about four weeks (`estimate`), and goslings are brooded like other poultry. Ganders can be aggressive in the breeding season.
- Health and husbandry: HPAI is a real risk, along with coccidiosis, wet-feather conditions, gizzard worms and foot problems. Reportable-disease and premises rules mirror the poultry rules already modelled. Feather collection must happen at natural molt or after slaughter; live plucking is prohibited on welfare grounds and is never modelled as a shortcut.
- Labour: daily feed, water and fence moves; spring egg collection; molt observation; predator checks; catching and transport.
- Manure and bedding: pasture deposits plus shelter bedding, handled through the existing manure storage and spreading windows.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `goose` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: goose row with feed ids, cycle, products, daily feed/water/product/manure and `estimate` provenance.
   - `catalog/data/products/livestock.json`: `goose-meat`, `goose-eggs`, `goose-down` and `gosling` products with provisional anchors.
   - `catalog/data/products/feed.json`: goose grower and layer rations.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if the chain is species-keyed.
   - `catalog/data/genetics/genetics.json`: goose sire and dam reference rows.
   - Manure facility row for a goose shelter in the animals catalog.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.goose` and cycle constants.
   - Buy-side caps in `tools/livestock/registry-livestock-sales.ts` (`HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`) and product-to-species mapping in `speciesForLivestockProduct`.
   - `engine/species-husbandry.ts`: goose detail mapping and any goose chores.
   - `engine/poultry.ts` and `PoultryBatchState.kind`: a goose batch kind or a parameterised duration table instead of the layer/broiler switch.
   - `engine/housing-grazing.ts`: `AU_PER_HEAD_BY_SPECIES.goose` and `SUSTAINABLE_AU_PER_HA.goose`.
   - A weeding work order that draws on a paddock or orchard block, plus a molt feather-harvest action behind a welfare gate.
3. Calibration stage: seasonal lay curve, gosling mortality, grazing intake, market weight, down yield and price bands against Iowa references.

Existing runs stay byte-identical because the species is absent from the opening farm and no default herd references it.

## Equipment and facilities

- Brooder, shelter, feeders and waterers; electric netting and movable pens for weeding; night predator enclosure.
- Incubator or hatchery goslings; egg trays, candler and cartons.
- Plucker, scalding tank, cooler and freezer, or a custom-exempt processor; a down bag for molt feathers.
- Crates and a trailer for live haul.

Details and planned catalog rows: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Markets and buyers

- Hatcheries for goslings and breeding stock.
- Direct holiday whole-bird sales, farmers markets, restaurants and freezer trade.
- Egg buyers: bakers, restaurants and direct customers.
- Down and feather buyers for craft and bedding use (a small value stream).
- Orchard, vineyard and market-garden growers who hire weeding flocks.
- 4-H and open-class show sales.

Perishability: eggs and fresh meat are short-lived, holiday demand is seasonal, and down is a storable byproduct.

## Economics

Provisional only (`estimate`): gosling cost, feed intake with grazing credit, gosling mortality, market weight, egg price, down yield and the weeding service fee. All values need a calibration pass against USDA NASS Iowa poultry counts, ISU Extension small-flock budgets, hatchery price sheets and down buyer quotes. Success criterion: modelled returns fall inside a plausible Iowa small-flock budget band, and weeding savings cannot be double-counted as free feed and a free service.

## Data requests (external sources needed)

- USDA NASS Iowa poultry inventory and value series that include geese or other poultry.
- Hatchery gosling prices and seasonal availability.
- ISU Extension small poultry or goose enterprise budget.
- Down and feather buyer prices and grading.
- Iowa poultry processor and custom-exempt capacity for geese.
- HPAI response rules for Iowa goose premises (IDALS, USDA APHIS).
- Seasonal lay, incubation and grazing-intake references from a breed association or extension specialist.

Each missing number blocks a calibration claim; without them this stays a proposal with provisional anchors only.

## lat.md call-outs

Existing:

- `[[livestock#Poultry lifecycle and hatchery]]`
- `[[livestock#Herds]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Welfare and husbandry]]`
- `[[livestock-systems#Disease and health]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`
- `[[community-welfare#Animal care]]`
- `[[environmental-systems#Manure management]]`

When implemented, update those sections and add a short goose note covering seasonal laying, grazing and molt-only feather harvest. Do not add it to lat.md before implementation.

## Risks and open questions

- HPAI can wipe out a flock; the benchmark must not make disease free money.
- Predation is the normal outcome without a night enclosure.
- Feather harvest is welfare-sensitive; live plucking must never be the profitable choice.
- Unmoved weeding flocks damage the crop they were meant to protect.
- Market depth for meat, eggs and down is thin, and data on Iowa geese is scarce.

1. Should geese share the layer batch kind with a seasonal modifier, or get their own batch kind?
2. Is weeding a work order on a crop zone, a grazing use of a paddock, or both?
3. Should down be collected only at molt and after slaughter, and how is that enforced in the action table?
4. Does grazing credit reduce purchased feed or create a separate weed-pressure benefit, without double-counting?

## Acceptance ideas

- Adding the goose catalog rows leaves every existing opening and golden run byte-identical.
- A goose batch cannot exceed its housing cap through a tool argument.
- Feather harvest is refused outside molt and never pays for a live bird.
- A weeding flock reduces weed pressure on the target block but causes crop damage if it is not moved on schedule.
- Off-season laying is near zero and the spring peak is seeded, not constant.
- Grazing intake and gosling survival invariants hold across a 200-seed sweep.
