# Squab pigeons (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [turkeys.md](./turkeys.md), [poultry-additions-equipment.md](../equipment/poultry-additions-equipment.md).

## Why Iowa

Squab is a genuinely niche Iowa enterprise and the document should say so. Iowa has show and racing pigeon clubs, loft keepers on acreages and in towns, and squab sold through ethnic groceries and restaurants in Des Moines and other Iowa cities; we have no sourced evidence of a large Iowa squab processor. It is included because it is the clearest small-scale test of pair-based poultry reproduction, and because a market exists even where volume is tiny.

What the benchmark cannot test today: a bird that is bred and fed by its parents rather than by an incubator and brooder, a loft with nest boxes instead of a brooder barn, and a product that moves through live-bird and ethnic channels as often as through a processor.

## Fit with the current system

- Reuses: the poultry lifecycle seam in `engine/poultry.ts` where it applies (`registerPoultryCycle`, `advanceHatcheryNight`, `placeChicks`, `poultryAlerts`, `poultryNextActions`), herd state, health, welfare, housing, withdrawal and mortality settlement (`engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/housing.ts`, `engine/livestock-constants.ts`), the species chores `check_brooder`, `manage_litter` and `mortality_pickup` (`engine/species-husbandry.ts`), housing kinds (`brooder`, `confinement`, `pen` in `engine/housing.ts#HOUSING_KINDS`), processing and auction paths (`engine/livestock-processing.ts`), and manure facilities (`catalog/data/animals/animals.json`).
- Genuinely new: a `squab` id in `ANIMAL_IDS`, a loft housing kind, pair records with nest boxes, a biparental incubation and hatch model, a crop-milk growth curve, a squab meat product, a breeding-pair product and a live-bird sale gate.
- Closest existing analogue: broilers and layers. Not a relabel: reproduction is pair-based and continuous, squabs are fed by both parents, incubation is shared by the pair and needs no artificial incubator, and processing is small-scale and often on-farm.

## Agronomy or husbandry requirements

Animals:

- Housing and space: a loft with a nest box per pair, perches, a fly pen and a roof and screens that stop hawks, owls and raccoons. Capacity is per pair and per nest box rather than per bird.
- Feed and water: a grain mix (corn, peas, wheat, sorghum), grit, minerals and clean water. Parents make crop milk for the first days and then feed grain directly.
- Breeding: birds pair-bond; two eggs per clutch; incubation is about 18 days with the male on days and the female at night; squabs are harvested at roughly 25-30 days; a productive pair re-nests several times per year, and fertility declines with age.
- Health and husbandry: canker (trichomoniasis), pigeon paramyxovirus (reportable), salmonella, mites, pox; predators are a real nightly risk; nest hygiene and banding records matter.
- Labour: daily feed and water, nest checks, candling, banding, loft cleaning, and processing or crating for sale.
- Manure and bedding: pigeon manure is a rich fertilizer, composted and spread like poultry litter.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `squab` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: a squab row (loft housing, pigeon ration, squab meat, breeding pair, manure) plus a loft manure facility row.
   - `catalog/data/products/livestock.json`: `squab`, `squab-breeding-pair`; `catalog/data/products/feed.json`: `pigeon-grain-mix` and `grit`.
   - `catalog/data/chains/chains.json`: a `squab-loft-year` chain (pair, hatch, grow, harvest, sell); `catalog/data/genetics/genetics.json`: utility breed rows (King, Carneau, Mondain, racing homer).
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.squab`, mirrored in `tools/livestock/registry-livestock-sales.ts`.
   - `engine/housing.ts`: a `loft` housing kind with nest-box capacity.
   - `engine/livestock-breeding.ts`: pair records, clutch interval and biparental incubation, or a `poultry.ts` pair-based batch type if the existing cycle can be parameterised.
   - Processing: a squab line in the existing small-batch processing path; live-bird sale with the same withdrawal and quarantine gates as other poultry.
3. Calibration stage: clutch interval, fertility, squab weight, feed per pair and price against Iowa loft records and market checks.

Existing runs stay byte-identical because no opening herd uses the species and no default references the new rows.

## Equipment and facilities

- Loft structure with nest boxes and fly pen, predator screens, nest bowls, banding pliers, a candler, a scale, crates, and a killing cone and plucker or a small processor.
- Details and planned catalog rows: [poultry-additions-equipment.md](../equipment/poultry-additions-equipment.md).

## Markets and buyers

- Ethnic groceries and restaurants (Asian, Hispanic, Middle Eastern) in Iowa cities.
- Live-bird markets and direct sale to households that prefer live birds.
- Farmers markets, chefs and freezer trade for dressed squab.
- Breeding stock to show and racing hobbyists, which is often the strongest local outlet.
- Composted manure as a minor fertilizer sale.

Grading is by live weight, plumpness and skin condition; squab is perishable and is often sold fresh or frozen the same week.

## Economics

Provisional only (`estimate`): pairs needed per year, squabs per pair per year, feed per pair, labour per squab, price per squab and live-bird differential. Squab commands a premium but volume is low and the market is opaque, so calibration must prove the loft is not a risk-free arbitrage and that labour is a dominant cost. No figure here is calibrated.

## Data requests (external sources needed)

- USDA AMS poultry price reports where squab is quoted, and any published squab grade or inspection terms.
- Iowa ethnic-market and restaurant price checks for dressed and live squab.
- Loft productivity records (clutches per pair, fertility, squab weight) from Iowa or Midwest breeders.
- Feed mix formulation and price; processing and inspection requirements for small poultry.
- Utility breed performance data from pigeon breed associations.

Each missing number blocks a calibration claim; without them the squab enterprise stays a provisional anchor.

## lat.md call-outs

Existing:

- `[[livestock#Poultry lifecycle and hatchery]]`
- `[[livestock#Herds]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Disease and health]]`
- `[[livestock-systems#Movement, processing, and reportables]]`
- `[[events-markets#Markets and prices]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a pair-based note to the poultry lifecycle section and a loft housing note. Do not add it to lat.md before implementation.

## Risks and open questions

- The market is small and opaque; a loft can produce more than it can sell.
- Live-bird welfare and disease (especially paramyxovirus) are real risks.
- Pair-based reproduction is a new model that could complicate the poultry seam.
- Predators can empty a loft in one night.
- Thin Iowa data makes every price a guess.

1. Is the id `squab`, `pigeon`, or a utility variant of an existing poultry herd?
2. Are pairs modelled as individuals with a bonded record, or as a herd with a nest-box count and fertility rate?
3. Does the product sell live, dressed, or both, and which gate applies to each?
4. Is this worth a dedicated seam, or a parameterised poultry batch with a pair-based reproduction flag?

## Acceptance ideas

- Adding the squab rows leaves every existing run byte-identical.
- A pair produces two squabs per successful clutch and cannot exceed loft nest-box capacity.
- A squab cannot be sold during a withdrawal or quarantine.
- Live-bird and dressed sales use different gates and different prices.
- A predator or disease night causes a real loss, not a free reset.
- Feed and labour costs make the loft unprofitable at low sale volume over 200 seeds.
