# Native seed and biomass grasses (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [native-seed-equipment.md](../equipment/native-seed-equipment.md) (planned sibling),
[grass-hay.md](../../similar/crops/grass-hay.md) (forage harvest patterns).

## Why Iowa

Iowa is prairie country, and native seed and grass biomass are real Iowa
enterprises. Seed growers produce big bluestem, little bluestem, Indian grass,
switchgrass, Canada wild rye, sideoats grama and wildflowers such as purple
coneflower, black-eyed Susan, butterfly milkweed and wild bergamot for
conservation plantings, roadside and pollinator projects, rain gardens and
prairie restoration. Switchgrass and other grasses are also baled for biomass,
bedding and erosion control, and conservation programs pay for established
cover. The register rates it P3.

It is worth benchmarking because one stand yields two products, seed and
biomass, and a conservation payment can be a third revenue stream.

What the benchmark cannot test today: a multi-year native stand, seed-shatter
windows, cleaning and germination grading, conservation payments, and biomass
bale contracts.

## Fit with the current system

- Reuses the forage enterprise: `engine/forage.ts#FORAGE_CROPS`,
  `#beginForageCut`, `#baleForage`, `#advanceForageNight`,
  `engine/forage-constants.ts#FORAGE_STORAGE`.
- Reuses ecosystem market enrolment: `engine/ecosystem-markets.ts#ecosystemPracticeEligible`,
  `#ecosystemCreditUnits`, `#verifyEcosystemCredits`,
  `#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`.
- Reuses direct and specialty sales: `engine/direct-channels.ts#directPremiumPct`;
  `engine/specialty-contracts.ts#contractSettlementCents`.
- Genuinely new: a native seed lot with species, germination, purity and pure
  live seed; seed-cleaning losses; a conservation seed contract; and a biomass
  bale contract.
- Closest analogue: grass hay plus an ecosystem enrolment. Not a relabel: the
  harvest can be seed rather than forage, the lot is graded by germination and
  purity, and a conservation program pays per acre rather than per tonne.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: prairie species suit Iowa soils and drought, with
  switchgrass tolerating marginal ground; wet-prairie species need wet ground.
- Calendar: seed dormant in late fall or early spring, mow weeds through
  establishment, and take the first seed crop in year two to four `estimate`;
  biomass is cut after dormancy.
- Nutrients and water: low input. Native prairie does not want nitrogen, and
  biomass harvest removes phosphorus and potassium. Irrigation is atypical.
- Rotation, pests and disease: long-lived stands with periodic burning
  `estimate`; weed competition, seed shatter, insects and voles are the main
  pressures.
- Harvest form: swath or combine seed heads, dry, debeard and clean; or mow,
  rake and bale biomass. Seed sells by pure live seed, not bulk weight.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: native species and `native-seed-lot`/`biomass-bale` ids in
   `catalog/schemas.ts`; native grass and wildflower profiles in
   `catalog/data/crops/`; seed, biomass, equipment and chain rows, all tagged
   `estimate`.
2. Mechanics stage: a new `engine/native-seed-enterprise.ts` with
   `establishNativeStand`, `harvestSeed`, `cleanSeed`, `gradeSeedLot`,
   `baleBiomass` and `advanceNativeSeedNight`, plus persisted state. Seed lots
   carry species, germination, purity, pure live seed, year and origin;
   cleaning yields a marketable lot plus chaff, and conservation enrollment
   reuses the ecosystem market path. Invariants: pure live seed equals
   germination times purity within rounding and cleaned mass never exceeds raw
   mass.
3. Calibration stage: establishment, seed yield, cleaning, germination and prices.

Existing runs stay byte-identical: no opening farm has a native stand, no
default contract references a native seed or biomass product, and the state
key is absent from old saves.

## Equipment and facilities

- Existing: `utility_tractor_75`, `baler_hay_equipment`, `forage_cutter`, mower.
- Needed: native seed drill, swather, seed-head attachment, debearder,
  air-screen cleaner, germination bench and round baler; plus a seed barn and
  bale storage.

Details and planned catalog rows:
[native-seed-equipment.md](../equipment/native-seed-equipment.md).

## Markets and buyers

- Native seed companies and nurseries, often on contract for specific species
  and origin.
- Conservation districts, USDA conservation programs and state or county
  roadside and pollinator projects.
- Landscape contractors, utilities and mine reclamation; biomass buyers for
  bedding, erosion control and energy; and carbon, water and biodiversity
  programs paying per acre-year.

Grading is by species, origin, purity and germination for seed, and moisture
and bale quality for biomass. Perishability is low if seed and bales are dry.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Seed cost, establishment | no anchor | `estimate` | Per acre, no harvest |
| Seed yield and germination | no anchor | `estimate` | Clean lb, species |
| Seed price, biomass, conservation | no anchor | `estimate` | PLS lb, bales, acre-year |

A calibration pass must prove seed yield, cleaning recovery, germination and
prices inside sourced bands, and that conservation payments plus biomass do not
make establishment risk-free.

## Data requests (external sources needed)

- ISU Extension prairie establishment and native seed production guidance.
- USDA NASS data, which has no dedicated Iowa native seed series, and native
  seed company contract terms and prices by species.
- USDA conservation payment rates, biomass prices, bale terms, seed cleaning
  recovery, germination test costs, and burn and weed-control costs.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Forage enterprise]]`
- `[[marketing-channels#Ecosystem markets]]`
- `[[compliance-trade#Certifications]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Native seed and biomass" section to
`lat.md/crops.md`. Do not add it to lat.md before implementation.

## Risks and open questions

- Establishment can fail in a weedy year, and the cost is sunk; seed yields
  are variable and shatter quickly.
- Conservation rules change; biomass markets are thin and transport-heavy;
  germination and origin requirements can reject a lot; payback is multi-year.

1. Are native stands forage stands, perennial blocks, or a new entity, and is
   seed the first product or biomass?
2. How are origin, germination and purity represented?

## Acceptance ideas

- Adding native seed rows leaves every existing opening and golden run
  byte-identical.
- A stand cannot be harvested for seed in its establishment year.
- Cleaned seed mass is less than raw mass, pure live seed reconciles, and a lot
  below the germination threshold is refused or discounted.
