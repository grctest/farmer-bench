# Sweet corn (crop)

Status: proposed, not implemented.
Priority: P1.
Group: similar.
Related: [popcorn.md](./popcorn.md), [green-beans.md](./green-beans.md).

## Why Iowa

Sweet corn grows across Iowa in two very different enterprises. Fresh-market
sweet corn is sold at roadside stands, farmers markets, CSAs and grocery
distributors around Des Moines, Ames and every small town in August.
Processing sweet corn is grown on contract for canning and freezing plants,
with tight delivery schedules and field-to-plant timing. Eastern Iowa and the
Mississippi valley have historically carried much of the processing acreage.
A Central-Iowa benchmark with grain corn but no sweet corn cannot test a
short-window perishable harvest, a processor delivery contract, or cooling
and grading before sale.

What the benchmark cannot test today: a corn-like crop with a days-long
harvest window instead of a weeks-long one, a fresh-versus-processing split,
cold-chain holding before sale, and a contract that pays on delivery timing
and grade rather than on elevators and futures.

## Fit with the current system

- Reuses: the annual crop stand path (`catalog/data/crops/corn.json` as
  agronomic parent, `engine/phenology.ts`, `engine/yield.ts`,
  `engine/harvest.ts` `harvestGrade`, `harvestToInventory`),
  `engine/crop-quality.ts` (`harvestQualityOverlay`), `engine/postharvest.ts`
  (`POSTHARVEST_LINES` wash_pack, hydro_cooler, forced_air_cooler,
  `processHarvestLot`), `engine/value-added-processing.ts`
  (`PROCESSING_LINES` canning and freezing), `engine/specialty-contracts.ts`
  (`contractSettlementCents`, `ipPremiumCents`), `engine/direct-channels.ts`,
  the `food_hub` and `direct_csa` channels, and `engine/timing-curves.ts`.
- Genuinely new: a `sweet_corn` profile with a very short harvest window and
  per-dozen price unit; a `seed-sweet_corn` product; perishable handling
  rows (high moisture, rapid sugar loss); a processor delivery contract with
  a daily intake cap and quality spec; and a fresh-market grade ladder.
- Closest existing analogue: field corn plus the cut-flower perishability
  pattern. Not a relabel: sweet corn is harvested at milk stage, loses
  sugar within days, sells by the dozen or ton, and splits fresh versus
  processing in a way grain corn does not.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: the same Central Iowa soils and climate as field
  corn. Sweet corn is more sensitive to cold, wet seedbeds and to
  germination problems than field corn.
- Calendar: staggered plantings from late April to early July
  (`estimate`) so harvest runs through the summer; harvest at 18–21 days
  after silking (`estimate`), or at the milk stage by kernel test. The
  harvest window per planting is roughly 3–5 days (`estimate`) before
  over-maturity, far shorter than grain corn's weeks.
- Nutrients and water: corn-like N demand but a shorter season, so
  side-dress timing is earlier. Irrigation is common on fresh-market and
  processing acreage in dry Julys to keep ears filled.
- Rotation, pests and disease: the same corn complex plus corn earworm,
  European corn borer, fall armyworm, smut and Stewart's wilt (flea beetles
  vector it, worse in early plantings). Fresh ears need insect-free cobs.
- Harvest form: hand-picked for small fresh-market stands or machine-picked
  for wholesale and processing. Fresh ears are cooled fast and sold by the
  dozen; processing ears are delivered by the ton to a plant on a schedule.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `'sweet_corn'` to `CROP_IDS` in
   `catalog/schemas.ts`; add `catalog/data/crops/sweet_corn.json` with
   `category: 'field_crop'`, GDD base 10, maturity below field corn
   (`estimate`), planting and a short `date_range` harvest window, a
   `dozen`-unit price basis (a new unit the schema must add), and
   `pollination_effect: null`; add `seed-sweet_corn` to
   `catalog/data/products/seed.json`; add a perishable grain-handling row;
   add varieties to `catalog/data/varieties/varieties.json`.
2. Mechanics stage: add `sweet_corn` to `TimingCropId` and `PLANTING_SLOPES`
   in `engine/timing-curves.ts`; add a sugar-loss decay to stored lots; wire
   the fresh path through `processHarvestLot` (hydro cooler or forced-air
   cooler) and the processing path through `PROCESSING_LINES.freezing` and
   `.canning` using a new `sweet_corn` alias; add a processor contract with a
   daily tonnage cap and a grade/moisture spec; add `sweet_corn` rows to the
   `direct_csa` and `food_hub` channels in
   `catalog/data/markets/markets.json`. Keep grain corn paths closed to the
   new id.
3. Calibration stage: fresh yield (dozens/ac), processing yield (t/ac),
   sugar-loss rate, cooling cost and processor price bands against ISU
   Extension and USDA NASS.

Existing runs stay byte-identical because the id is absent from the opening
farm and default rotation, and the new unit only enters new lots.

## Equipment and facilities

- Existing: row-crop tractors, 8-row planter (narrow rows are a variant),
  sprayer, grain truck for processing delivery, the `tmr_mixer` is not used.
- New: sweet-corn picker or a corn header set for ear harvest, a husking
  bed or husker, a hydrocooler or forced-air cooler (both already exist as
  postharvest lines), a refrigerated truck for wholesale, and a roadside
  stand/CSA packing bench.
- Facilities: a cooler for fresh ears (the flower cooler asset could share
  the concept, but a produce cooler is a separate capacity), and a
  processor intake dock with a daily cap.

## Markets and buyers

- Fresh market: farmers markets, roadside stands, CSAs, grocery and food
  hub distributors, agritourism.
- Processing: canning and freezing plants under contract, with delivery
  slots, grade standards and rejection rules.
- Perishability: fresh ears lose sugar quickly and need cooling; processing
  delivery is same-day and highly time-sensitive.

## Economics

Provisional only (`estimate`). Fresh market around 12,000–15,000 dozen/ac on
good ground at $0.40–0.60/dozen; processing around 4–5 t/ac at a contract
price of $50–70/t. Seed cost, hand-picking labour, cooling cost and
processor haul are the dominant costs. Calibration must prove within 15% of
ISU Extension enterprise budget for both a fresh-market and a processing
season, and that fresh sale returns are not a risk-free arbitrage over
processing contracts after cooling and shrink.

## Data requests (external sources needed)

- USDA NASS Iowa sweet-corn acreage, yield and value (fresh and processing).
- USDA AMS sweet-corn shipping-point and terminal prices.
- ISU Extension sweet-corn enterprise budget (fresh and processing).
- Processor contract terms: delivery window, grade, rejection, price.
- Cooling and shelf-life guidance for fresh ears.
- Corn earworm degree-day guidance and spray thresholds.

Each missing item blocks a calibration claim: without them the doc stays a
proposal with provisional anchors only.

## lat.md call-outs

Existing:

- [[crops#Crop development]]
- [[crops#Yield and harvest]]
- [[crops#Planting timing and weather losses]]
- [[crops#Crop quality and rotation memory]]
- [[crop-operations#Quality grading]]
- [[crop-operations#Specialty post-harvest and protected cultivation]]
- [[crop-operations#Value-added processing]]
- [[marketing-channels#Specialty contracts]]
- [[marketing-channels#Direct channels]]
- [[catalog-domains#Schema and validation]]

When implemented, update the [[catalog-domains#Schema and validation]] crop
count, add a sweet-corn note to [[crop-operations#Quality grading]] and to
[[crops#Yield and harvest]]. Do not edit lat.md before implementation.

## Risks and open questions

- A new sale unit (`dozen`) touches price quoting, capacity and grade paths.
- Sugar loss and cooling must not be optional, or fresh sales become free
  money.
- Processor intake caps can strand a load; rejection rules must be explicit.
- Staggered planting is a planning burden the benchmark should reward.

1. Is fresh sweet corn sold by the dozen or by weight at wholesale?
2. Should processing delivery be a contract object or a market channel?
3. Does sweet corn share corn's rotation host group or get its own?

## Acceptance ideas

- Without the new rows, every opening and golden run is byte-identical.
- An uncooled fresh lot loses grade and value within the published window.
- A processing load past the daily cap is refused or queued, not paid.
- Fresh and processing paths cannot both pay on one field-year.
- A 200-seed sweep keeps sugar-loss decay monotone and non-negative.
