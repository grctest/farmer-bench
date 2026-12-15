# Horses (animal)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [equine-equipment.md](../equipment/equine-equipment.md).

## Why Iowa

Iowa has a broad equine economy that is not a meat enterprise: boarding stables, lesson
and training barns, 4-H and show families, trail riding, draft teams at fairs, carriage
and hayride operations, and breeding farms. Central Iowa around Des Moines and Ames has
the densest boarding and lesson demand. There is no equine slaughter outlet in Iowa, so
a horse is an asset valued by age, training, temperament and show record, not cull
weight.

The benchmark cannot test today: a non-food animal valued by training and service,
boarding contracts with custody and liability, arena and lesson scheduling, a foaling
watch, and farrier, trailer and insurance costs.

## Fit with the current system

- Reuses herd state and individual detail (`engine/livestock.ts`,
  `engine/livestock-detail-tick.ts`), care ages (`engine/care.ts#careStatus`), paddock
  grazing (`engine/grazing.ts#PaddockState`) and `HOUSING_KINDS` (`engine/housing.ts`).
- Reuses manure storage (`engine/manure-storage.ts`), labour and work orders
  (`engine/scheduler`), direct sales (`engine/direct-channels.ts`), agritourism
  (`AGRITOURISM_OFFERINGS` in `engine/diversified-enterprises.ts`), insurance
  (`engine/insurance-engine.ts`, `engine/non-crop-insurance.ts`) and NAV valuation
  (`engine/zone-observability.ts#livestockNavValueCents`).
- Genuinely new: boarding contracts and custody, lesson and training sessions with arena
  capacity, training-driven value appreciation, non-food NAV treatment, a mare/foaling
  class, and equine liability and care-custody-control cover.

Closest analogue: the guardian dog (working, non-food) combined with the dairy cow
(individual animals, breeding, care clocks). Not a relabel: horses are boarded for third
parties, trained to appreciate, ridden, and have no cull or milk product.

## Agronomy or husbandry requirements

Animals:

- Breeds and uses: Quarter Horse, Thoroughbred, Arabian, draft breeds (Belgian,
  Percheron, Clydesdale) and ponies; western, dressage, jumping, trail, driving and
  draft work.
- Housing and space: stalls (12 ft by 12 ft is common, `estimate`), run-in sheds, dry
  lots, paddocks, indoor and outdoor arenas, and a round pen. Fencing is 4-5 ft board,
  woven wire with a top rail, or electric tape; gates, wash rack, tack room, hay storage
  and a quarantine stall are needed.
- Feed and water: hay as the base, concentrate by work level, salt and minerals, rotated
  pasture. Water must be heated in winter; slow-feed hay nets reduce waste.
- Breeding: mare gestation is about eleven months (`estimate`), by live cover or AI,
  with foal watch, colostrum and weaning; stallions need their own fencing. Coggins and
  equine infectious anaemia status gate movement.
- Health and husbandry: farrier every 4-8 weeks (`estimate`), dental care, vaccinations
  (EEE/WEE, West Nile, tetanus, rabies, strangles), faecal-egg deworming, lameness,
  colic, strangles quarantine and insurance exams.
- Labour: feeding twice daily, stall cleaning, turnout, exercise and riding, lesson instruction, and night foal watch in spring.
- Manure and bedding: bulky stall waste (manure plus bedding), composted or stacked and spread under the winter-window rules.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `horse` to `ANIMAL_IDS` so housing, manure and insurance plumbing accept it; the row is non-food.
   - `catalog/data/animals/animals.json`: a `horse` row (stall barn plus paddock plus
     arena, hay/concentrate/mineral feed, no food products, breeding/working cycle, daily
     feed/water/manure, estimate provenance) and `facility_horse_barn`.
   - `catalog/data/products/feed.json`: `horse-concentrate` and horse mineral;
     `catalog/data/products/housing.json`: stall barn and arena;
     `catalog/data/equipment.json`: horse trailer, saddle and tack, arena drag;
     `catalog/data/genetics/genetics.json`: Quarter Horse and draft pedigree rows.
2. Mechanics stage:
   - `engine/state/herd-state.ts`: equine fields (use, training days, stall or paddock, boarder counterparty, appraisal value).
   - New `engine/equine.ts`, persisted through `ExtendedSystemsState` like `valueAdded`:
     boarding contracts (rate, care duties, notice), lesson booking against arena capacity
     per hour, training progression that raises appraisal value, and draft-service
     sessions.
   - `engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` has no horse entry, so
     `cull_livestock` and `send_to_processing` must refuse with a named non-food path;
     `engine/livestock-value.ts` gains a training-aware appraisal instead of a meat value.
   - `engine/livestock-breeding.ts#herdBreedingSpecies` (cow/ewe/sow) adds a `mare` class,
     and `engine/advanced-reproduction.ts#breedable` accepts it so foaling uses the
     existing parturition, `assist_birth` and colostrum path.
   - `engine/housing-grazing.ts#ANIMAL_UNITS` and
     `engine/grazing.ts#DAILY_MANURE_KG_PER_HEAD` gain horse entries;
     `engine/care.ts#careStatus` gains farrier, dental and vaccination ages.
   - `engine/non-crop-insurance.ts`: care-custody-control and mortality cover; liability
     incidents post to the ledger and community standing.
     `engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` gains riding lesson, hayride
     and draft demonstration.
3. Calibration stage: board and lesson rates, hay intake, farrier and vet costs, values
   by training level, insurance premiums and foaling rates against Iowa references.

Existing runs stay byte-identical because no opening herd uses the species and the new systems are optional and canonically omitted.

## Equipment and facilities

- Stall barn with tack room, wash rack and quarantine stall; arena and round pen; board or electric fencing and gates.
- Horse trailer, saddles and tack, arena drag, manure spreader and water heaters; the existing hay baler covers hay.
- Farrier and vet kit; helmet and safety gear for lessons.

Details and planned catalog rows: [equine-equipment.md](../equipment/equine-equipment.md).

## Markets and buyers

- Boarding clients paying monthly board, and lesson or training clients.
- Horse sales through auction, consignment sales and private treaty.
- Draft services (logging, demonstrations, carriage and hayrides) and agritourism such as riding lessons and farm visits.
- Hay sold off the farm, and composted manure.

Horses are long-lived and illiquid: a sale takes months, and a boarder leaving takes revenue with them.

## Economics

Provisional only (`estimate`): monthly board per horse, lesson and training rates, horse
values by training, hay and feed per horse, farrier and vet costs, insurance premium,
and arena capital. NAV values livestock at book value with a health and condition
haircut (`livestockNavValueCents`), which undervalues a trained horse and never rewards
training. Calibration must show boarding covers feed, labour and facility upkeep across
a year, and that a lesson program is not a licence to print money.

## Data requests (external sources needed)

- USDA NASS Iowa equine inventory and value data.
- Iowa boarding, lesson and training rate surveys (ISU Extension or Iowa horse industry sources).
- Farrier, veterinary, dental and hay costs; care-custody-control and mortality premiums.
- Iowa equine activity liability law and standard boarding-contract terms (verify with an Iowa attorney).
- Arena and stall construction costs, and foaling and weaning rates.

Each missing number blocks a calibration claim; the tagged `estimate` figures above (stall size, gestation, farrier interval) stay placeholders.

## lat.md call-outs

Existing:

- `[[livestock#Herds]]`, `[[livestock#Detail levels]]`, `[[livestock-systems#Genetics and breeding]]`
- `[[livestock-systems#Housing and grazing]]`, `[[livestock-systems#Disease and health]]`, `[[livestock-systems#Species-specific husbandry]]`
- `[[community-welfare#Animal care]]`, `[[community-welfare#Housing and pasture]]`
- `[[enterprise-economics#Ancillary income]]`, `[[enterprise-economics#Upkeep, insurance, and lending]]`
- `[[information-programs#Insurance]]`, `[[finance#Credit and debt]]`, `[[marketing-channels#Direct channels]]`
- `[[environmental-systems#Manure management]]`, `[[scoring#NAV and outcomes]]`, `[[machinery-labor#Labor]]`, `[[scheduler#Work orders]]`, `[[catalog#Catalog bundle]]`

When implemented, update `[[livestock-systems#Housing and grazing]]` with arena and stall housing, `[[scoring#NAV and outcomes]]` with non-food animal valuation, and `[[information-programs#Insurance]]` with care-custody-control cover. Do not edit lat.md before implementation.

## Risks and open questions

- Liability from lessons and boarded horses is the largest financial risk.
- The equine market is faddish and illiquid; value can fall quickly.
- Welfare failures (neglect, lameness, colic) must not be profitable.
- Boarding is a service business with thin margins and demanding clients.
- A non-food asset breaks assumptions in cull, processing and NAV code.

1. Is a horse a `livestock` herd, a separate `equine` registry, or both?
2. Does boarding revenue belong to a contract system or an agritourism offering?
3. Should draft horses ever substitute for tractor power, or only perform demonstrations and services?
4. How is a trained horse's value appraised without a market price feed?

## Acceptance ideas

- Adding the horse rows leaves every existing opening and golden run byte-identical.
- `cull_livestock` and `send_to_processing` refuse a horse with a named non-food path instead of silently minting a meat product.
- A boarding contract cannot house more horses than the stalls and paddocks allow.
- Lesson bookings cannot exceed arena capacity per hour.
- Training raises appraisal value monotonically with recorded sessions, and the NAV line reflects it.
- A mare foals through the existing parturition path, and a missed foal watch carries a real mortality risk.
- Manure volume per horse is booked to storage and must be spread within the permitted windows.
