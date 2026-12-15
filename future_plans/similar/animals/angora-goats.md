# Angora goats (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [meat-goats.md](./meat-goats.md), [dairy-goats.md](../../new/animals/dairy-goats.md), [llama-alpaca-fiber-equipment.md](../equipment/llama-alpaca-fiber-equipment.md), [small-ruminant-and-bison-handling-equipment.md](../equipment/small-ruminant-and-bison-handling-equipment.md).

## Why Iowa

Iowa's Angora presence is small and honest about it: fiber-goat breeders on acreages, 4-H fleece projects, yarn shops and fiber festivals, and mixed flocks that keep Angoras or Angora crosses for mohair alongside meat and milk goats. Commercial mohair is a Texas-centered industry, not an Iowa one, so this is a niche entry justified by the fiber clip it exercises rather than by Iowa volume. It belongs because the benchmark already plans goat herds and already has a wool clip, and a fiber goat is the case that ties them together.

What the benchmark cannot test today: a goat herd whose primary product is a graded fiber clip plus cull meat, a twice-yearly shearing calendar with cold-stress risk, and fiber priced by micron and kemp rather than by live weight.

## Fit with the current system

- Reuses: the planned goat rows and herd seams from [meat-goats.md](./meat-goats.md) and [dairy-goats.md](../../new/animals/dairy-goats.md) - `ANIMAL_IDS` in `catalog/schemas.ts`, herd state in `engine/livestock.ts` and `engine/livestock-tick.ts`, `engine/species-husbandry.ts` (`detailKindFor` already maps `'goat'` to `small_ruminant`, plus `hoof_check` and `parasite_check`), `engine/livestock-breeding.ts`, litter reproduction and pasture housing in `engine/housing.ts`.
- Reuses: the wool clip path, `engine/animal-enterprises.ts#shearWool` with `WOOL_KG_PER_HEAD`, `WOOL_CENTS_PER_LB` and `woolGradeForHerd`, and `engine/livestock-husbandry.ts#shearingYield` plus `shearReliefActive`. The `woolLastShearYearIndex` gate shared with `husbandry_task shear` must be extended, not bypassed, so one clip cannot be credited twice.
- Reuses: the fiber equipment family in [llama-alpaca-fiber-equipment.md](../equipment/llama-alpaca-fiber-equipment.md) and the chute and handling rows in [small-ruminant-and-bison-handling-equipment.md](../equipment/small-ruminant-and-bison-handling-equipment.md).
- Genuinely new: an `angora_goat` id in `ANIMAL_IDS`, a `mohair` product with a micron and kemp grade, a twice-yearly clip cadence with a cold-stress window, a fiber-mill processing chain, and kid and cull-doe sale rows.
- Closest existing analogue: sheep for the clip and the meat goat plan for the herd. Not a relabel: Angoras are shorn twice a year, mohair is graded by micron and kemp, goats need copper, and a shorn goat in Iowa winter is a real welfare risk that a sheep flock does not carry to the same degree.

## Agronomy or husbandry requirements

Animals:

- Housing and space: a dry barn with deep bedding and a windbreak; Angoras are less cold-hardy than other goats, especially right after shearing. Kidding pens, goat-tight woven-wire fence with an electric offset strand, and a dry loafing area.
- Feed and water: hay, pasture and browse as the base, copper-bearing goat mineral (sheep mineral is deliberately copper-free), grain in late gestation and for finishing, and clean water from cleaned troughs.
- Breeding: seasonal; bucks fenced separately in rut; does commonly have one to two kids; gestation about 150 days; spring kidding so kids are not born on a freshly shorn doe.
- Health and husbandry: barber pole worm with FAMACHA scoring, coccidiosis in kids, hoof rot, CL, CAE and Johnes; scrapie is regulated in goats. Shearing cuts, sunburn and hypothermia after shearing, and kemp contamination in the fleece.
- Labour: twice-yearly shearing by a crew, fiber sorting and bagging, daily feed and water, kidding watch, parasite scoring, hoof trimming.
- Manure and bedding: dry bedding, stockpiled and spread like sheep manure.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `angora_goat` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: an Angora row (pasture, hay and browse, mohair, kid, cull-doe, manure) plus a `facility_goat_shed` manure row.
   - `catalog/data/products/livestock.json`: `mohair`, `goat-kid`, `cull-doe`; `catalog/data/products/feed.json`: `goat-mineral` (copper-bearing) and a goat ration alongside `sheep-mineral`.
   - `catalog/data/chains/chains.json`: a `fiber-goat-year` chain (shear, sort, mill, sell); `catalog/data/genetics/genetics.json`: Angora fleece-weight and fiber-diameter rows.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.angora_goat`, mirrored in `tools/livestock/registry-livestock-sales.ts` (`divergentHerdCapacitySpecies` asserts the sync).
   - `engine/animal-enterprises.ts`: a twice-yearly clip cadence and micron/kemp grading extending `shearWool`; `engine/livestock-husbandry.ts`: post-shear cold-stress relief and a shearing-cut complication on the husbandry stream.
   - `engine/value-added-processing.ts`: a fiber-mill line (skirt, wash, card, spin) with bounded throughput.
   - Sale rows for mohair bales, breeding stock and cull goats.
3. Calibration stage: fleece weight, micron distribution, kemp share, kid rate, mohair price and shearing cost against producer and breed-association data.

Existing runs stay byte-identical because no opening herd uses the species and no default references the new rows.

## Equipment and facilities

- Electric shears with combs and cutters, a stand or tilt table, a sorting table, a scale, fiber bags and tags, hoof trimmers, a FAMACHA card, a chute and handling panels, and a stock trailer.
- Fiber mill access (custom mill or on-farm carder and spinner) for the value-added path.
- Details: [llama-alpaca-fiber-equipment.md](../equipment/llama-alpaca-fiber-equipment.md) and [small-ruminant-and-bison-handling-equipment.md](../equipment/small-ruminant-and-bison-handling-equipment.md).

## Markets and buyers

- Mohair buyers and fiber co-ops, which are largely outside Iowa; this is the thin, price-taking end of the market.
- Custom fiber mills, yarn shops, fiber festivals and direct fleece sales to hand-spinners.
- 4-H fleece shows and breeding-stock sales, often the strongest local outlet.
- Auction and direct sale of cull does, bucks and kids for meat; pelts as a minor outlet.
- Grading: micron, kemp, staple length and cleanliness drive fiber price; live weight and condition drive the meat sale.

## Economics

Provisional only (`estimate`): fleece weight per head per clip, micron distribution, kemp share, mohair price per pound, shearing cost, kid rate and cull value. The mohair price is thin and volatile and the clip alone rarely covers animal care, so breeding stock and meat usually carry the flock. Calibration must prove the flock is not a risk-free arbitrage and lands inside an Iowa small-ruminant budget band. No figure here is calibrated.

## Data requests (external sources needed)

- USDA NASS mohair production and price series (national, Texas-dominated) and USDA AMS mohair price reports.
- Angora breed association fleece weights, micron ranges and EPDs.
- Iowa fiber festival and yarn-shop price checks for raw mohair and processed yarn.
- Custom-mill processing fees, turnaround and minimum lot sizes.
- Shearing crew rates and availability in Iowa.
- ISU Extension goat budgets and fiber-goat enterprise notes.

Each missing number blocks a calibration claim: without them the clip stays a provisional anchor.

## lat.md call-outs

Existing:

- `[[livestock#Herds]]`
- `[[livestock#Detail levels]]`
- `[[livestock-systems#Routine procedures]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Disease and health]]`
- `[[livestock-systems#Genetics and breeding]]`
- `[[marketing-channels#Direct channels]]`
- `[[environmental-systems#Manure management]]`
- `[[catalog#Catalog bundle]]`

When implemented, update the wool-clip note in Routine procedures and add a fiber-goat note to the species husbandry section. Do not add it to lat.md before implementation.

## Risks and open questions

- The mohair market is small, distant and price-taking; a flock can be profitable on paper and unsellable in practice.
- Post-shearing cold stress is a welfare and mortality risk in an Iowa winter.
- Goat mineral is copper-bearing and toxic to sheep; co-grazing must stay correct.
- Parasite pressure and kidding losses can dominate.
- Thin Iowa data makes calibration a guess unless producer records arrive.

1. Should goats be one `goat` id with meat, dairy and fiber enterprise variants, or separate `meat_goat`, `dairy_goat` and `angora_goat` ids? The existing `detailKindFor` branch already anticipates `'goat'`.
2. Is the clip a herd-level annual product like wool, or a per-animal lot tied to individual detail?
3. Does mohair go straight to a buyer, or through a mill chain with its own capacity?
4. Should a shorn Angora carry a distinct cold-exposure state, or reuse the existing shelter and welfare seams?

## Acceptance ideas

- Adding the Angora rows leaves every existing run byte-identical.
- A doe cannot be shorn twice in one half-year through the shared `woolLastShearYearIndex` gate.
- A shorn goat exposed to hard cold without shelter shows a health or mortality consequence.
- Mohair grade (micron, kemp) changes the sale price, and kempy fleece is discounted.
- Shearing one herd through `husbandry_task shear` and `shearWool` cannot double-credit the same clip.
- Sheep fed goat mineral suffer copper toxicity; goats fed sheep mineral show a deficiency.
