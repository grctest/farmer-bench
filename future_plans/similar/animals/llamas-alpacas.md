# Llamas and alpacas (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [llama-alpaca-fiber-equipment.md](../../similar/equipment/llama-alpaca-fiber-equipment.md).

## Why Iowa

Iowa's llama and alpaca population is small-farm acreage stock: breeding farms,
fiber producers, 4-H families, and guard llamas run with sheep or goats. Fleece,
yarn and stock sell at fiber fairs and direct. They exercise the only fiber clip
outside sheep, the only guardian outside a dog, and a long-gestation camelid
cycle.

What the benchmark cannot test today: shearing a non-sheep fiber species,
grading a fleece on another value ladder, or assigning a non-dog guardian.

## Fit with the current system

- Reuses the wool clip (`engine/animal-enterprises.ts#shearWool`,
  `woolGradeForHerd`, `engine/livestock-husbandry.ts#applyWoolClip`), herd state
  and mortality (`engine/livestock.ts`, `[[livestock#Herds]]`), small-ruminant
  chores (`detailKindFor`, `SPECIES_CHORES`), pasture rotation
  (`AU_PER_HEAD_BY_SPECIES`) and guardian assignment
  (`engine/predation.ts#assignGuardian`, `MAX_GUARDIAN_HERDS`), all governed by
  `[[livestock-systems#Routine procedures]]`.
- Genuinely new: `llama` and `alpaca` ids in `ANIMAL_IDS` (`catalog/schemas.ts`),
  housing and buy-side caps, fiber products, feed and genetics rows, a camelid
  breeding window, and generalizing the sheep-only clip gate and dog-only
  guardian gate.

Closest analogue: sheep for the clip, `guardian_dog` for protection. Not a
relabel: camelids are induced ovulators with an eleven-month gestation, one
cria, padded feet and a different fleece grade.

## Agronomy or husbandry requirements

Animals:

- Housing, feed and water: three-sided shed with a winter windbreak,
  electric-offset woven-wire paddocks, water kept open in winter, hay with
  limited grain and camelid mineral; obesity and hepatic lipidosis are risks.
- Breeding and health: induced ovulation, roughly eleven months gestation
  (`estimate`), one cria, spring births; annual spring shear, toe-nail trimming,
  fighting teeth, cria coccidiosis, mites, TB testing for movement.
- Labour and manure: daily feed and water, weekly condition scoring and dung
  collection, an annual shearing crew; dung piles are valuable as compost.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `llama` and `alpaca` to `ANIMAL_IDS`;
     `animals.json`: two rows (pasture/shed housing, hay plus camelid mineral,
     fiber and manure products, cycle, daily feed/water/manure, `estimate`
     provenance) and `facility_camelid_shed`; `products/livestock.json`:
     `llama-fiber`, `alpaca-fiber`, `camelid-compost`; `products/feed.json`:
     `camelid-mineral`; `genetics/genetics.json`: sire/dam fleece EPD rows.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.llama` and `.alpaca`,
     mirrored in `HERD_CAPACITY_CAPS` in
     `tools/livestock/registry-livestock-sales.ts` and checked by
     `divergentHerdCapacitySpecies`; `engine/housing-grazing.ts`: AU and manure
     entries.
   - `engine/animal-enterprises.ts#shearWool`: replace the hard
     `speciesId !== 'sheep'` gate with a fiber-species profile table, keeping
     sheep's published numbers; `husbandry_task shear` reads the same gate;
     `CULL_PRODUCT_BY_SPECIES` gets no meat entry, so the cull path refuses
     with a named non-food route.
   - `engine/species-husbandry.ts#detailKindFor` maps both camelids to
     `small_ruminant`; `engine/livestock-breeding.ts#BREEDING_WINDOWS` gains a
     camelid class; `engine/predation.ts#assignGuardian` accepts a gelded guard
     llama.
3. Calibration stage: fleece kg/head, fiber price by grade, cria mortality,
   gestation, feed intake and guardian efficacy against Iowa references.

Existing runs stay byte-identical because no opening herd uses either species,
the sheep clip keeps its profile, and the guardian path only changes when a
camelid is assigned.

## Equipment and facilities

- Shed and paddock fencing, hay and mineral feeders, heated waterer, shearing
  stand, sorting and skirting table, scale, halters, camelid chute, and fiber
  storage out of the weather; on-farm washing and drying, or a mill contract.

Details and planned catalog rows: [llama-alpaca-fiber-equipment.md](../../similar/equipment/llama-alpaca-fiber-equipment.md).

## Markets and buyers

- Fiber co-ops, small mills, yarn shops, fiber fairs and online fiber sales;
  breeding-stock and show sales; guard-llama sales to sheep and goat owners;
  composted manure to gardeners and nurseries.

Fiber is storable but perishable in quality: a skirted, dry, graded fleece
sells as blanket, a contaminated one as seconds; breeding stock sells on
pedigree, not weight.

## Economics

Provisional only (`estimate`): purchase price per head, annual fleece weight,
fiber price by grade, shearing fee, feed and mineral cost, compost value.
Nothing is calibrated; a calibration pass must show the fiber clip alone rarely
covers the animal's annual cost and no premium fleece is risk-free arbitrage.

## Data requests (external sources needed)

- USDA NASS llama and alpaca inventory and sales data for Iowa and the nation,
  plus ISU Extension camelid care guidance.
- Breed-association fiber grade standards, fleece weights, and fiber auction or
  co-op price reports by grade and micron; shearing contractor rates and
  Midwest fiber mill processing fees.
- USDA APHIS and IDALS TB testing and movement rules; camelid gestation, cria
  mortality and dystocia rates from a vet or breed association.

Each missing number blocks a calibration claim; without them this stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing: `[[livestock#Herds]]`, `[[livestock-systems#Housing and grazing]]`,
`[[livestock-systems#Species-specific husbandry]]`, `[[livestock-systems#Routine procedures]]`,
`[[livestock-systems#Genetics and breeding]]`, `[[livestock-systems#Disease and health]]`,
`[[livestock-systems#Predation and barn hygiene]]`, `[[events-markets#Markets and prices]]`,
`[[marketing-channels#Direct channels]]`, `[[environmental-systems#Manure management]]`,
`[[catalog#Catalog bundle]]`, `[[scheduler#Work orders]]`.

When implemented, update those sections with a camelid note covering the
generalized fiber clip and the guard-llama path. Do not edit lat.md first.

## Risks and open questions

- The fiber market is thin and price-volatile; a premium fleece is not a
  business, and a guard llama can be injured by dogs or coyotes.
- TB and other reportable diseases create sale blocks, and wet, cold winters
  plus parasite loads are welfare constraints.

1. Are llamas and alpacas two species ids, or one `camelid` id with variants?
2. Should the fiber clip generalize the sheep path, or become `shearFiber`?
3. Is a guard llama a guardian assignment like a dog, or a predation control?
4. Is the cull path a non-food refusal, or a breeding/companion sale?

## Acceptance ideas

- Adding the camelid rows leaves every opening and golden run byte-identical.
- `shearWool` still accepts sheep unchanged, now accepts camelids, refuses a
  non-fiber species, and takes one clip per herd per year.
- A guard llama reduces predation only while healthy and assigned, within the
  `MAX_GUARDIAN_HERDS` bound, and housing caps and manure volumes hold through
  tool arguments across a 200-seed sweep.
