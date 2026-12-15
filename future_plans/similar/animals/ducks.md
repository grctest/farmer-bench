# Ducks (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [turkeys](./turkeys.md), [poultry additions equipment](../../similar/equipment/poultry-additions-equipment.md).

## Why Iowa

Ducks are kept on Iowa small farms and acreages for meat and eggs, shown in
4-H poultry projects, and supplied by mail-order hatcheries with a long
presence in the state. This is a small but real poultry sector; no inventory
figure is asserted here until USDA NASS data is pulled.

What the benchmark cannot test today: waterfowl housing with water access, an
egg-versus-meat breed split inside one species, and a poultry species that can
carry HPAI with mild signs while still being a transmission risk.

## Fit with the current system

- Reuses: the poultry lifecycle in `engine/poultry.ts` (`registerPoultryCycle`,
  `setIncubatorEggs`, `placeChicks`, `advanceHatcheryNight`); brooder housing
  (`engine/housing.ts#HOUSING_KINDS`); herd health, welfare and withdrawal
  (`engine/livestock.ts`, `engine/livestock-tick.ts`); the HPAI night draw; egg
  grading and cold chain; chores `check_brooder`, `manage_litter`,
  `collect_eggs` and `mortality_pickup` (`engine/species-husbandry.ts#SPECIES_CHORES`).
- Genuinely new: a `duck` id in `ANIMAL_IDS`; a duck house with water access; a
  28-day incubation (the layer/broiler constant is 21); separate egg-type and
  meat-type duck roles; a niacin starter requirement; pond water-quality state
  with botulism risk; a duck egg product distinct from hen eggs.
- Closest existing analogue: layer and broiler. Not a relabel because ducks
  need water access, have a longer incubation, grow faster and heavier, produce
  wetter litter, and can be either an egg or a meat enterprise depending on
  breed.

## Agronomy or husbandry requirements

Animals:

- Housing and space: dry house with deep bedding, ventilation and shade, plus
  a pond or water troughs; predator-proofing against fox, mink and raptors;
  ducklings need warm, dry brooding.
- Feed and water: duck starter with niacin, grower and finisher rations, layer
  ration and grit; water for drinking and mating; pond water can be a disease
  reservoir.
- Breeding: incubation about 28 days; hatchery or natural brooding; breed
  differences (Pekin for meat, Khaki Campbell or Runner for eggs, Muscovy for
  brooding and meat); sexing and drake ratios.
- Health and husbandry: HPAI, botulism, coccidiosis, bumblefoot, wet bedding
  and predators; ducks are messy drinkers.
- Labour: daily feed and water, bedding changes, egg collection (floor eggs
  are common), pond maintenance.
- Manure and bedding: wet litter composted and spread under the existing
  manure rules.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `duck` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: duck row plus a duck-barn manure facility row.
   - `catalog/data/products/livestock.json`: `duck-meat`, `duck-eggs`, `duckling`; `catalog/data/products/feed.json`: `duck-starter`, `duck-grower`, `duck-finisher`, reusing `layer-ration`.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if species-keyed; `catalog/data/genetics/genetics.json`: duck sire/dam rows.
2. Mechanics stage:
   - `engine/poultry.ts`: `registerPoultryCycle` accepts `duck`; add a duck incubation constant or make `INCUBATION_DAYS` species-keyed; a duck batch kind with an egg-type or meat-type role.
   - `engine/housing.ts`: a duck house kind (or a water-access seam on the pen) plus pond water-quality state; `HERD_HOUSING_CAPS.duck` in `engine/livestock-constants.ts` and mirrored caps in `tools/livestock/registry-livestock-sales.ts`.
   - `engine/species-husbandry.ts`: a `clean_pond` or water-check chore; floor-egg handling reused from the layer path.
   - HPAI: duck susceptibility with lower mortality but a carrier risk, reusing the quarantine and sale-block path.
3. Calibration stage: feed conversion, laying rate, egg weight, market weight, mortality and pond maintenance against Iowa references.

Existing runs stay byte-identical because no opening flock uses the species and the duck housing kind is not referenced by default.

## Equipment and facilities

- Duck house, brooder, pond or water troughs, feeders, waterers, egg baskets, crates and a live-haul trailer.
- Details and planned catalog rows: [poultry-additions-equipment.md](../../similar/equipment/poultry-additions-equipment.md).

## Markets and buyers

- Direct egg and meat sales, farmers markets, restaurants and ethnic markets.
- Hatcheries for ducklings and breeding stock; live auctions and 4-H shows.
- Duck processors exist in the Midwest but Iowa capacity is thin and must be
  confirmed before a contract model is claimed.
- Perishability: fresh eggs and meat; seasonal egg production; holiday demand.

## Economics

All figures are `estimate`: duckling cost, feed conversion, lay rate, egg
weight and price, market weight, dressing yield, and bedding and water costs.
Calibration must show the flock is not a risk-free arbitrage and that egg and
meat returns fall inside an Iowa Extension poultry budget band.

## Data requests (external sources needed)

- USDA NASS duck inventory, production and value series.
- USDA AMS duck and duck-egg price series, if published.
- ISU Extension poultry and 4-H duck materials.
- Hatchery catalogs and duckling prices.
- USDA APHIS HPAI guidance for waterfowl premises.
- Iowa processor capacity and contract terms.

Each missing number blocks a calibration claim.

## lat.md call-outs

Existing: `[[livestock#Poultry lifecycle and hatchery]]`, `[[livestock#Herds]]`,
`[[livestock-systems#Species-specific husbandry]]`,
`[[livestock-systems#Housing and grazing]]`,
`[[livestock-systems#Disease and health]]`,
`[[livestock-systems#Nutrition and growth]]`,
`[[events-markets#Markets and prices]]`, `[[marketing-channels#Direct channels]]`,
`[[environmental-systems#Manure management]]`, `[[catalog#Catalog bundle]]`.

When implemented, update those and add: a duck note under the poultry
lifecycle, a waterfowl housing and water-access subsection, and a note on
egg-type versus meat-type breeds. Do not add them to lat.md before
implementation.

## Risks and open questions

- HPAI can wipe out a flock; the benchmark must not make disease free money.
- Pond botulism and water quality can kill birds quickly.
- Predator losses are heavy without secure housing.
- Welfare questions around confined waterfowl and limited water access.
- Market depth for duck meat and eggs in Iowa is unproven.

1. Is the duck enterprise egg-first or meat-first, or a single flock with both?
2. Does water access belong in housing, a pond facility, or a separate state
   seam?
3. Should ducks share the poultry batch lifecycle or get a waterfowl batch
   type?
4. Which breeds anchor each role (Pekin for meat, Khaki Campbell for eggs)?

## Acceptance ideas

- Adding the duck rows leaves every existing run byte-identical.
- Incubation takes 28 days and requires heat and turning; a duck batch cannot
  hatch in 21.
- Duck eggs and duck meat enter their own product ids with correct units.
- HPAI exposure triggers a quarantine order and sale block, and the insurance
  path responds.
- A dirty pond raises botulism risk; cleaning lowers it.
- Housing and buy-side caps agree and cannot be exceeded through a tool
  argument.
