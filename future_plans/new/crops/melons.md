# Melons (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [cucumbers.md](./cucumbers.md), [winter-squash.md](./winter-squash.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Watermelon and muskmelon (cantaloupe) are grown across Iowa on diversified market farms, U-pick operations and roadside stands, usually on black plastic mulch or in high tunnels for an earlier crop. The season is short and the fruit is bulky and perishable, which makes harvest timing, pollination and direct sales the defining decisions. Iowa is not a melon state in the commodity sense, but the enterprise is real on the same Central-Iowa farms the vegetable umbrella targets.

What the benchmark cannot test today: a pollination-dependent fresh fruit harvested in several passes, melon ripeness and sugar grading, field heat and cooling, and a direct-market price that collapses when every grower's crop ripens at once. Pumpkin covers the pollination flag and a warm-season profile, but not a multi-pass hand harvest of a soft fruit.

## Fit with the current system

- Shared lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers melon-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and the pumpkin profile in `catalog/data/crops/pumpkin.json` as the warm-season, pollination-dependent row-crop template.
- Reuses pollination: `engine/bees.ts#CROP_POLLINATION` already carries a `melon` entry, and `pollinationFactor` plus the catalog `pollination_effect`/`pollination_dependent` fields price the yield effect.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `raiseTransplants`, `useTransplantBatch`) and protected cultivation (`engine/protected-cultivation.ts#buildProtectedStructure`, `protectedYieldFactor`, `frostBufferC`) for started plants and early tunnels.
- Reuses direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`) and the cooler lines in `engine/postharvest.ts#POSTHARVEST_LINES`.
- Genuinely new: melon grade bands (size, sugar, ripeness, sunburn), a multiple-pass harvest window keyed to ripeness rather than a single date, and a short field-to-cooler shelf life.
- Closest existing analogue: pumpkin. It is not a relabel because melons are hand-harvested repeatedly at ripeness, graded for eating quality, cooled immediately, and sold by count or pound at a much higher per-unit value.

## Agronomy or husbandry requirements

- Ground and climate: warm, well-drained sandy loam; pH around 6.0-6.8 (`estimate`); full sun, frost-sensitive, black plastic mulch and drip common; high tunnels advance the crop but raise disease pressure.
- Calendar: transplants started indoors a few weeks before the last frost and set out late May, or direct seed once soil is warm; muskmelon ripens earlier than watermelon. Harvest runs in repeated passes from August into September, and frost ends the season.
- Nutrients and water: compost-heavy bed, moderate N and adequate K; drip under plastic; water stress at fruit set costs size, and over-irrigation near ripening dilutes sugar.
- Rotation, pests and disease: cucumber beetle (bacterial wilt), squash vine borer, powdery mildew and Fusarium; protect bees at bloom, and melons share a host group with cucumbers and squash for rotation purposes.
- Harvest form: hand pick at ripeness (slip, tendril, ground spot), repeated passes, careful handling, forced-air cooling; culls and sunburned fruit are graded out.
- Varieties: watermelon and muskmelon types within one `melon` id, or separate ids if the profile fields diverge too far.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `melon` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/melon.json` with GDD, planting window, seed rate, harvest window, `yield_ceiling`, `base_price` per lb, `pollination_effect` and the `pollination_dependent` flag. Add a seed population band in `catalog/seed-populations.ts`, a handling row, seed product rows, a `TRANSPLANT_CROPS.melon` entry, and `melon` to the direct channel crop lists. No engine change.
2. Mechanics stage: repeated ripeness-keyed harvest (shared with the umbrella), melon grade bands, a short cooled shelf life, and a transplant-to-field path that consumes a nursery batch.
3. Calibration stage: yield, price, cull share, hand hours and cooling cost bands; golden scenarios for a pollination failure, a cold snap at transplanting and a glut week.

Existing runs stay byte-identical when the feature is absent: no opening field plants melon and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Plastic mulch layer, transplanter, drip tape, vine management tools, harvest bins, forced-air cooler and a market trailer.
- Existing lines that fit: `forced_air_cooler` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`); a high tunnel via `engine/protected-cultivation.ts`.
- Planned catalog rows and capacities: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, U-pick, CSA shares, roadside stands and restaurants.
- Wholesale: food hub, grocery and co-op produce buyers, distributors.
- Grading and perishability: eating quality and ripeness matter more than cosmetic grade for direct sales; wholesale wants size uniformity. Melons are heavy, fragile and short-lived once ripe, so a hot week can turn a good crop into cull.

## Economics

Provisional only (`estimate`): melons per acre, price per melon and per pound, transplant and plastic/drip costs, hand-harvest hours, cull share and cooling cost. No number is calibrated. A calibration pass must show that the enterprise can cover its plasticulture and labor cost in a normal year and that a pollination failure is a real loss rather than a cosmetic one.

## Data requests (external sources needed)

- ISU Extension melon or vegetable enterprise budget.
- USDA NASS Iowa melon acreage, production and value where reported.
- USDA AMS terminal-market and farmers-market melon prices for the region.
- Pollination response data for watermelon and muskmelon, plus plasticulture, transplant and cooling costs.
- Cull and shrink rates by market channel.

Each missing number blocks a calibration claim: without them the doc stays a proposal with `estimate` anchors.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Greenhouse climate and IPM]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[marketing-channels#Direct channels]]`, `[[enterprise-economics#Apiary quality]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a melon note under pollination. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Short season and frost risk make melons a high-variance enterprise.
- Pollination failure is easy to hide in a bad year; it must be attributable.
- The sector is small and local; benchmark weight must stay modest.

1. One `melon` id with varieties, or separate `watermelon` and `muskmelon` ids? The bees map is keyed `melon`.
2. Is ripeness a per-pass harvest gate or a grade attribute?
3. Do we model U-pick demand separately from wholesale?
4. Should high tunnels be required for the early window or optional?

## Acceptance ideas

- A melon stand is harvested in several passes, each lot graded and cooled, and never all at once.
- Low pollinator activity lowers yield through `pollinationFactor`, not a hard-coded penalty.
- A missed cooling step shortens shelf life and posts shrink.
- Every existing golden run is byte-identical with no melon profile active.
