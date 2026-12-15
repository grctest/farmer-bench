# Meat goats (animal)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [dairy goats](../../new/animals/dairy-goats.md), [small-ruminant and bison handling equipment](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md), [turkeys](./turkeys.md).

## Why Iowa

Meat goats are a real Iowa small-ruminant sector: Boer and Boer-cross herds on
small and mid-size acreages, 4-H projects, sale-barn auctions, and steady
ethnic demand (Halal and Latino buyers) around Des Moines and other Iowa
cities. Goats also work as brush control on rough pasture and woodland edges.
Inventory needs USDA NASS confirmation; the sector is real but small next to
cattle, hogs or sheep.

What the benchmark cannot test today: a small ruminant that browses rather
than grazes, escapes sheep-tight fencing, carries heavier parasite loads, and
sells by live weight class into auction and ethnic channels rather than as one
packer product.

## Fit with the current system

- Reuses: sheep herd state, detail level and withdrawal chain
  (`engine/livestock.ts`, `engine/livestock-tick.ts`); `hoof_check` and
  `parasite_check` (`engine/species-husbandry.ts#SPECIES_CHORES`); the doe
  breeding window (`engine/livestock-breeding.ts#BREEDING_WINDOWS`); litter
  reproduction (`engine/livestock-growth.ts`); pasture housing
  (`engine/housing.ts#HOUSING_KINDS`); manure facilities
  (`catalog/data/animals/animals.json`).
- Genuinely new: a `meat_goat` id in `ANIMAL_IDS`; copper-bearing goat mineral
  (sheep mineral is deliberately copper-free); goat fencing state; market
  classes (kid, yearling, doe, buck; auction versus direct ethnic sale);
  kidding and litter handling; `herdBreedingSpecies` mapping to `doe`.
- Closest existing analogue: sheep. Not a relabel because goats browse, need
  copper, escape fencing, carry barber pole worm harder, and sell differently.

## Agronomy or husbandry requirements

Animals:

- Housing and space: shed or run-in shelter, dry bedding, kidding pens, woven-wire fence with an electric offset strand; goat-tight is not sheep-tight.
- Feed and water: hay, pasture and browse base, copper-bearing goat mineral, grain for finishing and late gestation; clean water, since goats refuse fouled troughs.
- Breeding: seasonal; bucks in rut and fenced separately; does commonly have
  1-3 kids; gestation about 150 days; spring and fall kidding.
- Health and husbandry: barber pole worm and FAMACHA scoring, coccidiosis in
  kids, hoof rot, CL, CAE, Johnes; scrapie is regulated in sheep and goats.
- Labour: daily feed and water, fence checks, kidding watch, parasite scoring,
  hoof trimming.
- Manure and bedding: dry bedding, stockpiled and spread like sheep manure.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `meat_goat` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: goat row (pasture, hay/browse,
     chevon/kid/manure products) plus a `facility_goat_shed` manure row.
   - `catalog/data/products/livestock.json`: `chevon`, `goat-kid`,
     `goat-breeding-stock`; `catalog/data/products/feed.json`: `goat-mineral`
     (copper-bearing) and a goat ration alongside `sheep-mineral`.
   - `catalog/data/chains/chains.json`: extend `livestock-herd` if
     species-keyed; `catalog/data/genetics/genetics.json`: Boer/Kiko EPD rows.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.meat_goat`;
     `tools/livestock/registry-livestock-sales.ts`: mirrored `HERD_CAPACITY_CAPS`
     and `HERD_MIN_CAPACITY_CAPS` (`divergentHerdCapacitySpecies` asserts sync).
   - `engine/species-husbandry.ts`: `detailKindFor` already maps `'goat'` to
     `small_ruminant`; align the id, add a `check_fencing` chore, and make goat
     and sheep minerals non-interchangeable.
   - `engine/livestock-breeding.ts`: `herdBreedingSpecies` maps `meat_goat` to
     `doe` (the window exists but is unused); `engine/housing.ts`: goat
     fence-integrity state reusing `FENCE_DOWN`.
   - Sale registry rows for live auction versus direct ethnic sale.
3. Calibration stage: kidding rate, weaning weight, days to market, auction
   bands, parasite pressure and escape rates against Iowa references.

Existing runs stay byte-identical because no opening herd uses the species and
no default references the new rows.

## Equipment and facilities

- Woven wire, gates, energizer, posts, handling panels, chute, hoof trimmers,
  FAMACHA card, scale, kidding pens, stock trailer.
- Details: [small-ruminant-and-bison-handling-equipment.md](../../similar/equipment/small-ruminant-and-bison-handling-equipment.md).

## Markets and buyers

- Auctions and sale barns by weight class (kids, yearlings, does, bucks).
- Ethnic and Halal buyers and small processors serving Iowa cities.
- Direct freezer trade, farmers markets, 4-H and breeding-stock sales.
- Brush-control and prescribed-grazing contracts.
- Minimal grading: live weight, condition and health drive price; seasonality
  follows ethnic holidays and the kidding calendar.

## Economics

Provisional only (`estimate`): doe and buck purchase, kidding rate, weaning weight, days to market, auction price per pound, direct/ethnic premium, fencing, parasite treatment and predator loss. Calibration must prove the herd is not a risk-free arbitrage and lands inside an Iowa Extension meat-goat budget band. No figure here is calibrated.

## Data requests (external sources needed)

- USDA NASS Iowa goat inventory and sales; ISU Extension meat-goat budgets.
- Iowa sale-barn auction reports by weight class and season.
- Boer and Kiko breed EPDs (weaning weight, growth, litter size).
- USDA APHIS scrapie rules and IDALS premises requirements.
- Ethnic buyer requirements (halal, live versus processed), processor capacity, fencing, mineral and parasite-control prices.

Each missing number blocks a calibration claim.

## lat.md call-outs

Existing: `[[livestock#Herds]]`, `[[livestock#Detail levels]]`,
`[[livestock-systems#Species-specific husbandry]]`,
`[[livestock-systems#Housing and grazing]]`,
`[[livestock-systems#Disease and health]]`,
`[[livestock-systems#Genetics and breeding]]`,
`[[livestock-systems#Nutrition and growth]]`,
`[[events-markets#Markets and prices]]`, `[[marketing-channels#Direct channels]]`,
`[[environmental-systems#Manure management]]`, `[[catalog#Catalog bundle]]`.

When implemented, update those and add: a meat-goat herd-detail note, a
goat-fencing subsection, a small-ruminant market-class note, and a copper
toxicity note. Do not add them to lat.md before implementation.

## Risks and open questions

- Parasite pressure can make a naive model unrealistically profitable or fatal.
- Escaping goats could become a grind rather than a decision.
- Ethnic-market depth is opaque and price data is thin.
- Copper is required by goats and toxic to sheep; co-grazing must be correct.
- Predator and welfare risks mirror sheep with lighter fencing.

1. Species id `meat_goat`, or `goat` to match the existing `detailKindFor`
   branch that already anticipates `goat` and `doe`?
2. Are brush-control contracts a livestock enterprise, a service contract, or
   both?
3. Separate market-class products, or price modifiers on one live-animal
   product (as `lamb` is today)?

## Acceptance ideas

- Adding the goat rows leaves every existing run byte-identical.
- A herd cannot exceed `HERD_HOUSING_CAPS.meat_goat` through any tool argument.
- Sheep fed goat mineral suffer copper toxicity; goats fed sheep mineral show a
  deficiency.
- Fence failure produces an escape/loss event and a repair work order.
- Kidding produces a litter, and kids can be sold at weaning or finished.
- Auction and direct-ethnic prices diverge by class and season over 200 seeds.
