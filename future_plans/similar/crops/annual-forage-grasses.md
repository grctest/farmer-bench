# Annual forage grasses (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [grass-hay.md](./grass-hay.md), [corn-silage.md](./corn-silage.md), [triticale.md](./triticale.md), [cereal-rye.md](./cereal-rye.md).

## Why Iowa

Iowa livestock farms grow warm- and cool-season annual grasses as emergency and rotation
forage: sudangrass and sorghum-sudan for summer grazing, haylage and greenchop; pearl millet on
drought-prone ground; annual ryegrass for fall and spring grazing; teff as a short-season
summer forage. They fill the mid-summer pasture slump, follow failed or drowned-out crops, and
are common on beef and sheep operations - ordinary Iowa farming, not a specialty.

The forage enterprise has exactly two entries - `engine/forage.ts#FORAGE_CROPS` publishes
alfalfa and cover mix - so none of these species can be cut, baled, tested or budgeted, and the
`sorghum` crop in `catalog/data/crops/sorghum.json` is grain with no forage path. Untestable
today: a warm-season annual with a regrowth cycle, a summer-planted cut inside one year,
grazing of a fast-growing annual, or the nitrate and prussic-acid hazards these feeds carry.

## Fit with the current system

- Reuses the forage enterprise in `engine/forage.ts` (`FORAGE_CROPS`, `forageSourceMatches`,
  `beginForageCut`, `advanceForageNight`, `baleForage`, `testForageLot`, `setForageBudget`,
  `forageCoverDays`, `forageAlerts`; `[[crops#Forage enterprise]]`) and
  `engine/forage-constants.ts` (`FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`).
- Reuses the annual-crop stand (`sorghum.json`, `oats.json` templates),
  `catalog/schemas.ts#CuttingPlanSchema`, `catalog/crops.ts`, `engine/grazing.ts`
  (`PADDOCK_REST_DAYS_REQUIRED`), the winter ration in `engine/livestock-nutrition.ts`,
  `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, and the annual harvest guard in
  `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`.
- Genuinely new: five forage ids, `FORAGE_CROPS` rows, `forageSourceMatches` branches, a
  regrowth rule (the seam allows one cut per crop-year), nitrate and prussic-acid fields on
  `ForageLotRecord`/`ForageTestRecord`, and a frost-triggered hazard flag.

Closest existing analogue: grass hay and the cover-mix forage path. Not a relabel: these are
summer annuals with fast regrowth, different moisture and quality bands, real toxicity risk
after frost or drought, and some are grazed rather than baled.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: warm-season grasses want soil above roughly 18 C at planting
  (`estimate`) and are drought-tolerant; annual ryegrass is the cool-season option. Frost
  kills or injures the warm-season species and makes them a hazard.
- Calendar: plant late May to early July, first cut or graze 45-70 days later, then a regrowth cut; annual ryegrass plants in late summer for fall grazing or a spring cut.
- Nutrients and water: heavy nitrogen feeders (`estimate` 100-150 lb/ac), plus P/K; no legume credit.
- Rotation, pests and disease: follows small grains or a failed crop, shares the small-grain
  host group for sorghum types, and armyworm can strip a sudan stand.
- Harvest form: greenchop, haylage (wrapped or bunker), dry hay (harder with thick stems), or
  rotational grazing; haylage moisture is far higher than dry hay. Feed hazards (already
  named in `plans/05-livestock.md`): nitrate accumulation in drought-stressed forage and
  prussic acid after frost on sorghum types, both testable attributes of a lot, not advice.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: `catalog/schemas.ts` gains the five ids in `CROP_IDS`, a raised
   `CropCatalogSchema` cardinality and a `cutting` plan for the summer species;
   `catalog/data/crops/*.json` gets one profile per species (windows, GDD, seed rates, yield
   ceiling, base price, `estimate` provenance) plus `README.md` rows; `products/seed.json`
   gets seed SKUs, `grain-handling.json` haylage and dry-hay moisture rows, and
   `products/feed.json` a haylage product if `hay`/`silage` are not enough.
2. Mechanics stage: `engine/forage.ts` gets `FORAGE_CROPS` rows (moisture bands, quality,
   yield) and `forageSourceMatches` branches that leave the alfalfa and cover branches
   untouched; `WET_BALING_SEVERE_MOISTURE_PCT` reads the cut crop's handling row; a regrowth
   rule allows a second cut after computed GDD; `ForageLotRecord`/`ForageTestRecord` gain
   `nitratePpm`/`prussicAcidPpm` drawn from species and stress (drought, freeze) and fed into
   the livestock health model as `plans/05-livestock.md` describes.
3. Calibration stage: per-cut yield, moisture, quality bands, N response, hazard thresholds
   and price against ISU and USDA sources; a sweep showing a frosted sorghum lot fed too soon
   costs herd health.

Existing runs stay byte-identical: no opening field plants these species, the new
`FORAGE_CROPS` entries are additive, and the alfalfa and cover branches of
`forageSourceMatches` are untouched.

## Equipment and facilities

- Existing: `forage_cutter`, `baler_hay_equipment`, tractors, grain truck, skid loader with
  forks, grain storage.
- Needed: a mower-conditioner for thick-stemmed sudan, a wrapper for baleage, a chopper wagon
  if greenchopped, electric fencing if grazed, a moisture tester, and bunker or bag storage.

## Markets and buyers

- Fed on the farm to beef, dairy, sheep and goats; the primary market is the herd.
- Hay auction and broker sales for surplus bales, with quality specs; custom grazing and
  chopping services for neighbours.
- Baleage is mostly on-farm; nitrate-flagged lots must be priced as a health risk, not a
  premium. Seasonality is strong and perishability is storage-driven (wet bales heat).

## Economics

Provisional only (`estimate`): seed cost, N rate, per-cut yield, haylage price and grazing
days per acre. Repo anchors are shape references, not quotes: `hay` in `products/feed.json` is
about 18 cents/kg and alfalfa base price in `alfalfa.json` is 15,000 cents/t, both
`estimate`/low. Calibration must prove yields and quality against ISU Extension data, that a
regrowth cut is not free (water, N, time), and that a flagged lot fed anyway costs more in
health than it saves in feed.

## Data requests (external sources needed)

- ISU Extension forage publications for the five species; USDA NASS Iowa hay production and
  price series by type.
- Nitrate and prussic-acid thresholds, sampling protocol, lab costs, regrowth GDD, per-cut
  yield for central Iowa, seed prices and typical N rates.

Each missing number blocks a calibration claim and keeps the profiles `estimate`/low.

## lat.md call-outs

Existing: `[[crops#Forage enterprise]]`, `[[crops#Crop development]]`,
`[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`,
`[[livestock-systems#Nutrition and growth]]`, `[[livestock-systems#Forage test turnaround]]`,
`[[livestock-systems#Species-specific husbandry]]`, `[[events-markets#Markets and prices]]`,
`[[catalog#Catalog bundle]]`. When implemented, update the forage enterprise section to name
the species, regrowth rule and hazard attributes. Do not add it to lat.md before implementation.

## Risks and open questions

- Frost and drought turn a good feed into a poisonous one; the model must not let an agent
  ignore it for free. The single-cut-per-year guard is a simplification regrowth would replace.
- Warm-season annuals can be over-weighted against Iowa's perennial hay base, and haylage
  moisture bands are harder to hit than dry hay (a wet bale can combust).

1. One crop id per species, or one `annual_forage` id with species seed SKUs?
2. Does grazing reuse the pasture path in `engine/grazing.ts` or the intercrop graze helper?
3. Are nitrate and prussic acid attributes of the test record, the lot, or both, and how many regrowth cuts before the stand is spent?

## Acceptance ideas

- Adding the species leaves every existing opening and golden run byte-identical.
- A frosted sorghum-sudan lot carries a prussic-acid flag and feeding it in the unsafe window
  harms herd health; a drought-stressed lot carries a nitrate flag and is allowed but risky.
- A regrowth cut needs enough GDD, pays real N and water, cannot double-book the growth, and
  alfalfa cut, quality and storage behaviour are unchanged.
