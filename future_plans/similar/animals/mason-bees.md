# Mason bees (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md), [hardy-small-fruits.md](../crops/hardy-small-fruits.md).

## Why Iowa

Iowa has apple orchards, market vegetables and greenhouse growers, and the blue orchard bee (*Osmia lignaria*) is native here and managed elsewhere in the Midwest for early-season orchard pollination. Leafcutter bees and bumble bees are the other real alternatives: bumble bees pollinate greenhouse tomatoes, and leafcutters serve alfalfa seed and some vegetables. This is a niche enterprise, but it is genuinely different from the honey bee apiary that already exists, and Central Iowa orchards are the natural test case.

What the benchmark cannot test today: a pollinator with an annual, solitary life cycle, no honey, no colony split and no winter colony; a nesting-house asset with a cocoon inventory; and a pollination contract that delivers nesting sites rather than hives.

## Fit with the current system

- Reuses: the apiary system in `engine/bees.ts` (`createApiarySystem`, `updateColony`, `pollinationFactor`, `effectiveHives`, `requiredHivesPerAcre`, `pollinationSensitivity`, `apiaryBloomActive`, `forageWeatherFactor`) and its lat.md section `[[livestock#Apiary]]`.
- Reuses: bloom and site quality in `engine/apiary-quality.ts` (`assessHiveSiting`, `bloomBonusForField`, `geographyForageFactor`) and the pollination contract plumbing in `engine/apiary-booking-fee.ts` where a fee and deposit are settled.
- Reuses: `ANIMAL_IDS`' existing `bees` entry and the crop side of pollination in `engine/bees.ts#pollinationFactor`, which already prices a pollinator into crop yield.
- Genuinely new: a `mason_bee` colony kind with an annual life cycle, a nesting-house facility, a cocoon inventory with cold storage, no honey harvest, and a pollination-service contract without hive delivery.
- Closest existing analogue: the honey bee apiary. Not a relabel: mason bees are solitary and annual, produce no honey or wax, have no queen or split, do not overwinter as a colony, and are measured in nesting holes and cocoons rather than hives.

## Agronomy or husbandry requirements

Animals:

- Housing and space: a south- or east-facing nesting house of drilled wood blocks or cardboard tubes, a mud source nearby, shelter from rain, and predator netting. Capacity is in nesting holes, not head.
- Feed and water: none. Adults forage nectar and pollen from bloom; there is no syrup, ration or winter feed.
- Breeding and life cycle: spring emergence is temperature-driven and must line up with apple or cherry bloom; mating follows; females nest for a few weeks, laying eggs that become larvae, pupae and cocoons by fall. Cocoons are harvested, cleaned and cold-stored over winter, then set out at bloom.
- Health and husbandry: chalkbrood, mites, parasitic wasps (mono), woodpeckers and ants; pesticide exposure during bloom is the main acute risk. Bumble bees for greenhouses have their own annual colony life and are bought rather than overwintered.
- Labour: seasonal rather than daily - set out, monitor, harvest cocoons, clean and store, and return them at bloom.
- Manure and bedding: none.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `mason_bee` to `ANIMAL_IDS` (or a pollinator subtype if the apiary id is preferred).
   - `catalog/data/animals/animals.json`: a mason bee entry (nesting house, no feed, cocoon product, no manure) with provenance tags.
   - `catalog/data/products/livestock.json`: `mason-bee-cocoons`; `catalog/data/chains/chains.json`: an `orchard-pollination` chain; `catalog/data/equipment.json`: `nesting_house`, `cocoon_cooler`.
2. Mechanics stage:
   - `engine/bees.ts`: an annual pollinator branch with emergence tied to bloom degree-days, nesting-hole capacity and cocoon inventory, and `pollinationFactor` reuse with no honey path.
   - `engine/apiary-gates.ts`: skip split gates for the solitary kind; keep colony-id high-water if houses are identified.
   - `engine/apiary-booking-fee.ts`: a pollination contract that settles a service fee without hive delivery.
   - Storage: cocoon cold-storage capacity in the cooler pattern from `engine/infrastructure-assets.ts`.
3. Calibration stage: emergence timing, nesting success, cocoon multiplication rate, pollination efficacy and cocoon price against ISU and grower data.

Existing runs stay byte-identical because no opening apiary uses the kind and the honey path is untouched when it is absent.

## Equipment and facilities

- Nesting houses and tube or block liners, cocoon harvesting and cleaning tools, a humidified cooler or fridge for winter storage, a mud tray, predator netting, and a shelter.
- Orchard side: the sprayer and cooler rows in [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).
- No dedicated apiary equipment document exists yet; the nesting-house family would join one when it is written.

## Markets and buyers

- Orchard pollination contracts, paid per acre or per nesting site.
- Vegetable and seed growers who rent leafcutter or bumble bees.
- Nursery stock and garden-centre sales of cocoons to home gardeners.
- Greenhouse tomato growers renting bumble bee colonies (a related but separate product).
- No honey outlet: the only products are pollination service, cocoons and, indirectly, better fruit set.

Grading is by cocoon count, viability and emergence timing against bloom; contracts are seasonal and weather-sensitive.

## Economics

Provisional only (`estimate`): cocoon cost, nesting-house cost, seasonal labour, pollination fee per acre and the fruit-set premium. Revenue is small and direct; most value is the crop pollination benefit. Calibration must prove a grower is not better off renting honey bees, and that a bad emergence year is a real loss. No figure here is calibrated.

## Data requests (external sources needed)

- ISU Extension pollination and native-bee publications, and Iowa orchard acreage and bloom dates.
- Mason bee release rates per acre and measured fruit-set gains from Midwest trials.
- Cocoon and nesting-house prices from suppliers and gardeners.
- Bumble bee colony rental prices for greenhouse tomatoes.
- Pesticide risk guidance for orchard bloom sprays.
- Cold-storage and humidity specifications for cocoon overwintering.

Each missing number blocks a calibration claim; until it arrives the enterprise is provisional.

## lat.md call-outs

Existing:

- `[[livestock#Apiary]]`
- `[[enterprise-economics#Apiary quality]]`
- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a native-pollinator note to the apiary section and the pollination-contract note. Do not add it to lat.md before implementation.

## Risks and open questions

- Spring emergence and bloom can mismatch, wiping out a season.
- Orchard sprays during bloom can kill the pollinators the orchard paid for.
- Parasites and chalkbrood build up without cocoon cleaning.
- Pollination benefit is easy to overclaim without a controlled trial.
- No honey means no second revenue stream.
- Iowa data on mason bee economics is thin.

1. Is `mason_bee` a new animal id, or a subtype of the existing `bees` apiary?
2. Are cocoons inventory, a colony, or both?
3. Does the pollination contract reuse the honey bee booking fee, or need its own terms?
4. Is greenhouse bumble bee rental part of this document or a separate one?

## Acceptance ideas

- Adding the mason bee rows leaves every existing run byte-identical.
- Mason bees never produce a honey lot, however long the run.
- Emergence follows bloom degree-days, and a late frost that kills bloom also reduces nesting.
- Cocoon inventory is bounded by nesting holes and storage capacity.
- No split or swarm action is offered for the solitary kind.
- Pollination benefit is capped by nesting capacity, not by the number of cocoons requested.
- Pesticide exposure during bloom reduces the next cocoon count over 200 seeds.
