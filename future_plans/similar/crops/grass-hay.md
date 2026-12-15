# Grass hay (crop)

Status: proposed, not implemented.
Priority: P1.
Group: similar.
Related: [buckwheat.md](./buckwheat.md) (cover/forage overlap).

## Why Iowa

Iowa farms harvest hay for beef cow herds, dairy, horses, sheep and goats, and cool-season grasses - timothy, bromegrass and orchardgrass - are standard Iowa hay species, often sown with alfalfa and sold through auctions, brokers, feed stores or directly to horse owners. Central Iowa has both livestock and horse markets, so grass hay is ordinary Iowa farming rather than a specialty.

The benchmark currently supports forage only for alfalfa and a cover mix: `engine/forage.ts` `FORAGE_CROPS` has exactly those two entries. Grass hay cannot be cut, baled, tested or budgeted, and the feed budget cannot serve a grass-fed herd or a hay-selling enterprise.

What the benchmark cannot test today: a second grown forage species, hay as a cash crop, horse-market quality specs, grass N fertilization (unlike alfalfa), and a grass-legume mixed stand.

## Fit with the current system

- Reuses the forage enterprise in `engine/forage.ts` (`FORAGE_CROPS`, `beginForageCut`, `advanceForageNight`, `baleForage`, `testForageLot`, `setForageBudget`, `forageCoverDays`, `forageAlerts`) and its lat.md section `[[crops#Forage enterprise]]`.
- Reuses `engine/forage-constants.ts` (`FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`) for barn, field stack, wrapped bag and bunker spoilage and capacity.
- Reuses the annual cut guard in `tools/registry-work-order-harvest.ts` (`createHarvestWorkOrder`) and the winter ration seam in `engine/livestock-nutrition.ts` (`dailyWinterStoredForageRationKgPerHead`, `topUpWinterReserve`).
- Reuses the crop catalog (`catalog/schemas.ts` `CROP_IDS`, `CuttingPlanSchema`, `stand_life_years`), `catalog/crops.ts` (`parseCropCatalog`), grain handling (`catalog/data/grain-handling.json`) and the feed product `hay` in `catalog/data/products/feed.json`.
- Reuses the market sale path `engine/markets.ts` (`sellSpotLot`, `spotQuoteForLot`) and `[[livestock-systems#Forage test turnaround]]`.
- Genuinely new: one or more grass hay ids, `FORAGE_CROPS` entries, a `forageSourceMatches` branch, a grass quality function analogous to `alfalfaForageQuality`, seed SKUs, and a hay sale channel with horse and dairy quality specs.
- Closest existing analogue: alfalfa. Not a relabel: grass does not fix nitrogen, needs N fertilizer, cures and grades differently, declines through sod binding, and the horse market cares more about softness, colour and weed-freedom than protein.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: cool-season perennials adapted across Iowa; generally more tolerant of wet, heavy soils and lower pH than alfalfa. Timothy, brome and orchardgrass differ in persistence, heat tolerance and winter hardiness; exact tolerances are `estimate` pending ISU data.
- Calendar: establish in spring or late summer, often with a nurse crop; first cut at boot or heading, later cuts through summer, and a fall stockpile for grazing or winter feed. Stand life is multi-year (`estimate`; the schema allows up to twenty years).
- Nutrients and water: nitrogen is the main input for grass hay, plus P/K maintenance and manure; no nitrogen fixation. Rainfall is the main water source; irrigation is unusual on hay ground.
- Rotation, pests and disease: grass host group, sod-bound decline, armyworm, rust and ergot pressure, plus weeds. Renovate when the stand thins. If grazed, respect `PADDOCK_REST_DAYS_REQUIRED` in `engine/grazing.ts`.
- Harvest form: repeated mow, windrow, cure and bale. Moisture is decisive; small squares serve the horse market while large rounds serve livestock.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage:
   - `catalog/schemas.ts`: append a `grass_hay` id to `CROP_IDS` and raise `CropCatalogSchema` crop-array cardinality from 17 to 18. One id first; timothy, brome and orchardgrass variants live in `seed_skus.json` so species choice is a seed decision, not three nearly identical crops.
   - `catalog/data/crops/grass_hay.json`: `category: forage`, `stand_life_years`, a `cutting` plan, per-cut GDD, planting and harvest windows, seed rates, yield ceiling, base price and provenance (`estimate`/low until sourced).
   - `catalog/data/grain-handling.json`: hay moisture bands and the severe wet-baling gate; `catalog/data/products/seed.json`: grass seed SKUs; `catalog/data/crops/README.md`: one row.
2. Mechanics stage:
   - `engine/forage.ts`: `FORAGE_CROPS.grass_hay` with target and safe moisture bands, base quality and yield; extend `forageSourceMatches` so a grass stand is a valid cut source without changing the alfalfa or cover branches.
   - `engine/forage.ts`: `WET_BALING_SEVERE_MOISTURE_PCT` currently reads the alfalfa handling row; read the handling row for the cut's own crop.
   - `engine/crop-quality.ts`: a grass quality function beside `alfalfaForageQuality` and `ROTATION_INTERVAL_YEARS.grass_hay`; `engine/timing-curves.ts`: establishment slopes if sown from seed.
   - `engine/markets.ts` or the market catalog: a hay auction or direct hay channel if bales are sold rather than fed.
3. Calibration stage: yield per cut, quality, price relative to alfalfa, storage losses and N response against ISU and USDA sources; a sweep confirming that a wet curing window costs a bale and that horse-quality hay needs the right cut timing.

Existing runs stay byte-identical because no opening field uses grass hay, the new `FORAGE_CROPS` entry is additive, and the existing alfalfa and cover branches of `forageSourceMatches` are untouched.

## Equipment and facilities

- Existing: `baler_hay_equipment`, `forage_cutter`, tractors, grain truck, skid loader with forks and the grain storage structures.
- Needed: mower-conditioner, rake/tedder, a small-square baler for horse hay, bale wagon or accumulator, moisture tester and a hay barn. A wrapper if hay is put up as baleage.
- Buildings: hay barn capacity in bales or tonnes, plus field-stack and wrapped-bag options already published by `FORAGE_STORAGE`.

## Markets and buyers

- Horse owners and boarding barns, who pay for clean, soft, weed-free hay.
- Beef and dairy producers buying by the tonne or by feed value.
- Hay auctions, hay brokers and feed stores; bedding and mulch users for lower-grade bales.
- Contract terms vary from spot auction to standing orders; grading covers moisture, protein or RFV, colour, weed content, mould and bale weight.
- Seasonality is strong: winter feeding demand and first-cut premium. Perishability is storage-driven: wet bales can combust.

## Economics

Repo anchors are provisional (`estimate`) and no grass-hay value is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Alfalfa hay base price | $200/t | `estimate` (plan 13) | Reference only, not a grass price |
| Hay feed product | 18 cents/kg (~$180/t) | `estimate` (feed catalog) | Existing feed anchor |
| Grass hay yield | no anchor | `estimate` | Per-cut data needed |
| Grass hay price | no anchor | `estimate` | Usually discounts to alfalfa on protein, premiums for horse quality |
| N fertilizer | existing catalog prices | repo | Real input for grass |

A calibration pass must prove modelled grass hay yield and price within 15% of the USDA NASS Iowa hay price for three seasons (or explain the deviation), that the horse-quality premium is bounded, and that the feed budget and a hay sale cannot both book the same bale.

## Data requests (external sources needed)

- USDA NASS Iowa hay production, stocks and prices by type (alfalfa, other hay).
- ISU Extension forage budgets and grass hay establishment/renovation guidance.
- Hay auction reports and horse-hay quality specifications.
- Seed prices for timothy, brome and orchardgrass.
- Nitrogen response and baling/storage loss data.
- Forage test reference bands for grass hay (protein, RFV, moisture).

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Forage enterprise]]`
- `[[crops#Crop development]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Nutrients and fertilizer]]`
- `[[livestock-systems#Forage test turnaround]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`

When implemented, update the forage enterprise section to name grass hay and add a note on N fertilization and horse-market grading. Do not add it to lat.md before implementation.

## Risks and open questions

- Curing weather is the main risk; a wet window can spoil a cut.
- The hay market is thin and quality is subjective, especially for horses.
- Wet bales can combust; storage losses must be paid, not hidden.
- Forage could be over-weighted relative to Iowa's corn-soybean base.
- Mixed alfalfa-grass stands complicate the single-species cut profile.

1. One `grass_hay` id with species seed SKUs, or three crop ids?
2. Are small square and large round bales separate products with separate prices?
3. Is hay sold spot, by contract, or only fed?
4. How are mixed alfalfa-grass stands represented?

## Acceptance ideas

- Adding grass hay leaves every existing opening and golden run byte-identical.
- A grass stand can be cut, raked, baled, tested and budgeted through the existing forage tools.
- `forageCoverDays` counts grass bales toward the winter feed budget.
- Alfalfa cut, quality and storage behaviour are unchanged.
- A full barn refuses a bale and leaves the windrow intact.
- Horse-quality grade gates a premium, and a wet bale either spoils or is refused.
