# Grapes (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [apples.md](./apples.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Iowa has a real vineyard and winery sector built on cold-hardy hybrid grapes:
estate wineries with tasting rooms, vineyards on the Loess Hills and in
northeast and central Iowa, and small plantings selling fresh grapes, juice and
jelly. It is a genuine Iowa farm enterprise and a useful counterweight to row
crops: several years before bearing, heavy annual pruning labour, and a
value-added winery that can dominate the economics.

The block system already publishes a grape profile, but the benchmark cannot
test today: cold-hardy variety choice, trellis and pruning system, bloom frost,
mildew and insect pressure, hand harvest, crush, fermentation, bottling and a
tasting room. Without those, a vineyard is only a cost-and-yield curve.

## Fit with the current system

- Reuses `PERENNIAL_PROFILES.grape` in `engine/perennial-blocks.ts` (700 chill hours, dormant days 345-60, thinning window 110-170, bearing age 3, biennial strength 0.07, target crop load 70, establishment 2,200,000 cents/acre, prune 28,000, thin 26,000, 8,000 lb/acre at bearing, 80 cents/lb; provisional bands).
- Reuses the block functions and tools (`establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, and the `*_perennial_*` tool family), including `TRAINING_SYSTEMS` and `TRAINING_SYSTEM_FACTORS`.
- Reuses the frost seam: `FROST_CROP_HARDINESS_C.grape` (-2 C, provisional) in `engine/water-rights.ts`, `blockWinterInjuryPctForCold` and `frostHarvestGateForField` in `engine/water-operations.ts`.
- Reuses the winery path in `engine/value-added-processing.ts` (`PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `finishedGoodSaleGate`, `advanceProcessingNight`, `disposeExpiredFinishedGood`) and the `value-added` chain in `catalog/data/chains/chains.json`.
- Reuses direct and specialty sales (`engine/direct-channels.ts`, `sell_direct`) and `AGRITOURISM_OFFERINGS` for tasting-room events.
- Reuses `engine/bees.ts` pollination helpers even though most commercial grapes are self-fertile.
- Genuinely new: a cold-hardy variety table with bud break, harvest and wine style; a `high_cordon` training system; cane versus spur pruning; grape disease and insect pressure; crush parameters; wine aging and bottle inventory; a tasting-room channel.

Closest analogue: the apple block, as a multi-year perennial fruit with
pruning, frost and a value-added outlet. It is not a relabel: vines are
trellised, pruned every dormant season with far more labour per acre, and the
winery converts a low-value fruit into a long-shelf-life product with tasting
room sales.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained soil with good air drainage, pH slightly acidic to neutral (estimate), full sun. The profile's 700 chill hours are modest, but winter trunk and bud injury and spring frost after bud break are the dominant risks.
- Calendar: dormant pruning, bud break in April-May, bloom in June, veraison in August, harvest August-October, then crush and fermentation.
- Nutrients and water: potassium matters for fruit and wine quality, nitrogen must be modest or canopy vigour explodes; irrigation is mainly for young vines and drought.
- Rotation, pests and disease: a perennial host, so replant and trunk disease matter. Key diseases are downy mildew, powdery mildew, black rot, Botrytis and phomopsis; key insects are Japanese beetle, grape berry moth and spotted wing drosophila, with birds and deer as vertebrate pressure.
- Pollination: most commercial hybrid and vinifera varieties are self-fruitful; wind moves pollen and bees are incidental. A pollinizer is generally not required, unlike apples.
- Harvest form: hand harvest into small lots, then crush, press and ferment.

Varieties: cold-hardy hybrids such as Marquette, Frontenac, La Crescent, Edelweiss, St. Croix, Brianna, La Crosse, Seyval blanc and Vignoles, plus seedless table types; the exact Iowa mix and hardiness data are a data request.

## Implementation proposal

1. Data-only stage: add a code-level variety table (bud break, harvest window, hardiness, wine style, table versus wine use) and a `high_cordon` entry in `TRAINING_SYSTEMS` and `TRAINING_SYSTEM_FACTORS`. Add `wine`, `grape-juice` and table-grape product rows under a new `orchard` product category in `catalog/data/products/manifest.json`, plus `wine` and `grape-juice` lines in `PROCESSING_LINES`.
2. Mechanics stage: in `engine/perennial-blocks.ts`, add variety selection, cane versus spur pruning, and a trellis field on `PerennialBlockState`; feed bloom frost into `blockWinterInjuryPctForCold`; add disease pressure through `recordBlockDiseasePressure`. Extend `processValueAddedBatch` for wine with fermentation time, bottle aging and a tasting-room sale channel.
3. Calibration stage: variety yields, pruning hours, frost loss, disease loss, crush yield and wine price bands against Iowa references.

Absent features stay byte-identical: a block with no variety or trellis uses
today's profile.

## Equipment and facilities

Tractor and mower, post driver, trellis wire and posts, pruning shears and
loppers, harvest knives and lug boxes, crusher-destemmer, press, fermenters,
barrels or tanks, bottling line and a tasting room. Details and planned
catalog rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- Estate winery and tasting room (direct-to-consumer bottles).
- Wholesale wine distributors and restaurants.
- Farmers markets and farm stands for table grapes, juice and jelly.
- U-pick and agritourism events at harvest.
- Custom crush or cooperative wineries for small vineyards.

Perishability: fresh grapes are short-lived, but wine is storable and the
winery absorbs a weak fruit year; the vineyard still bears the frost and
disease risk.

## Economics

Provisional only (`estimate`): the profile's establishment, pruning, yield and
price anchors are plan estimates. Vineyard establishment is capital-heavy
before the first bearing year, and winery capital can exceed the vineyard.
Success means grape revenue plus winery margin can repay establishment over
many seasons, that a frost or trunk-injury year is a real loss, and that wine
sales are constrained by demand and licensing rather than being unbounded.
No variety or wine style may be a risk-free arbitrage.

## Data requests (external sources needed)

- ISU Extension viticulture publications and the Midwest Grape and Wine Industry Institute's Iowa variety and winery data.
- USDA NASS Iowa grape acreage, production and value, where published; USDA AMS wine and grape price series.
- Cold-hardy variety trial data from the University of Minnesota and other Upper Midwest breeding programs.
- Trellis system, pruning labour and yield data from Iowa vineyards.
- Winery licensing and reporting requirements (TTB and Iowa Alcoholic Beverages Division).
- Crush yield, fermentation loss and wine price bands from Iowa wineries.
- Disease and insect monitoring thresholds for the Upper Midwest.

Each missing number blocks a calibration claim; without them the grape profile
remains a plan estimate.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[land-water#Irrigation hazards and frost]]`
- `[[marketing-channels#Direct channels]]`
- `[[marketing-channels#Specialty contracts]]`
- `[[enterprise-economics#Ancillary income]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a grape and winery subsection under the orchard section
and a wine entry under value-added processing. Do not add it to lat.md before
implementation.

## Risks and open questions

- Winter trunk injury can kill a vineyard in one polar-vortex year; cold-hardy hybrids reduce but do not remove the risk.
- Mildew pressure in humid Iowa summers makes the spray program decisive.
- Winery licensing, taxes and distribution rules can dominate the business.
- Tasting-room revenue could swamp grape revenue and distort the benchmark.

1. Is the Iowa model an estate winery, a grower selling to a winery, or both?
2. Should wine be a processing line with aging, or a separate winery subsystem?
3. Do we add `high_cordon` as a training system or map it to existing ones?
4. How is frost at bud break different from frost at bloom for grapes?

## Acceptance ideas

- Adding the grape variety and wine rows leaves every existing opening and golden run byte-identical.
- A frost after bud break reduces yield through the injury path, and a hardier variety loses less.
- Pruning labour scales with acres and the owner-hour cap can block a large vineyard's care in one day.
- A wine batch consumes exactly its grape input, ages, spoils after its shelf life, and sells only through an accepted channel.
- No harvest can be sold twice as fresh grapes and as wine.
