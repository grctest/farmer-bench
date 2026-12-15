# Microgreens (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable-enterprise.md](./vegetable-enterprise.md) (direct-market and cold-chain patterns), [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md) (planned sibling).

## Why Iowa

Iowa has small commercial microgreen growers serving restaurants, grocery
produce departments, food co-ops, CSAs and farmers markets from indoor racks in
sheds, basements and greenhouses, especially in the Des Moines metro and college
towns. It is a small indoor specialty sector, not a field crop, but it is real
Iowa farming and the register rates it P3 because the volume is thin.

Microgreens invert the field model: ten-to-twenty-five day cycles, no soil
budget, stacked trays, artificial light and humidity-driven spoilage. They are
also a short-shelf-life product where food safety is the dominant risk.

What the benchmark cannot test today: an indoor stacked-tray enterprise with
successive plantings, a harvest that is a cut-off tray rather than a field
pass, a lighting and climate energy cost, and a food-safety recall path on a
ready-to-eat product.

## Fit with the current system

- Reuses protected structures and climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`).
- Reuses post-harvest cooling and graded lots (`engine/postharvest.ts#POSTHARVEST_LINES` `hydro_cooler`/`forced_air_cooler`, `#processHarvestLot`).
- Reuses direct channels and buyer standing (`engine/direct-channels.ts#directSalePriceCents`, `#directStandingDelta`, `engine/buyer-standing.ts`).
- Reuses food-safety lot identity (`engine/food-safety.ts#traceabilityComplete`).
- Reuses labour and task assignment (`engine/labour-system.ts#createLaborSystem`, `engine/task-assignments.ts#planChore`).
- Genuinely new: a microgreen tray entity with sowing date, substrate, germination darkness, light phase, harvest readiness and a yield-per-tray; a lighting energy draw; and a sanitation record.
- Closest existing analogue: a greenhouse transplant batch raised in trays. It is not a relabel because a microgreen is harvested whole, consumed raw, has a ten-to-twenty-five day cycle, and fails through contamination rather than stand loss.

## Agronomy or husbandry requirements

- Ground and climate: no field soil. Trays on racks in a building or greenhouse, warm germination `estimate` 18-24 C with high humidity, then cooler `estimate` 18-21 C with strong light and airflow. Pea and sunflower need more light and space than brassica mixes.
- Calendar: sow year-round on a schedule, often several times a week, with a dark germination phase `estimate` 3-5 days and a light phase `estimate` 7-14 days depending on species and season.
- Nutrients and water: a soilless substrate (peat or coir) or a hydroponic mat, bottom watering, and little or no fertilizer for a ten-day crop. There is no N/P/K field budget.
- Rotation, pests and disease: mold, damping-off, and seed-borne pathogens dominate. Sanitation of trays, water and racks matters far more than rotation. Occasional aphids and fungus gnats.
- Harvest form: cut above the substrate with a knife, hand-harvested per tray, chilled quickly, sold by the ounce or pound, often in clamshells or lidded pint containers.

## Implementation proposal

1. Data-only stage: add a `microgreens` crop id in `catalog/schemas.ts#CROP_IDS` or a closed microgreen species list; add substrate, seed and container rows in the products catalogs; add a `microgreen_mix` product; add a `direct_local` or new `grocery_direct` channel `crop_ids` entry in `catalog/data/markets/markets.json`; add lighting and rack equipment rows in `catalog/data/equipment.json`. All tagged `estimate`.
2. Mechanics stage: a new `engine/microgreen-enterprise.ts` with `sowTray`, `advanceMicrogreenNight`, `harvestTray` and `disposeTray`, plus a persisted `MicrogreenEnterpriseState`. Contamination reads humidity, temperature and a persisted sanitation record through the `greenhouseDiseaseFactor` shape rather than a second model. Lighting and climate energy post to utilities. A `manage_microgreens` tool covers sow, harvest, sanitize and dispose with typed result codes. Invariants: tray count is bounded, harvest never exceeds standing tray weight, no lot prices without a grade, and a contaminated tray cannot be sold.
3. Calibration stage: tray yields, contamination rates, labour, energy and prices against Iowa references.

Existing runs stay byte-identical: no opening farm has a microgreen enterprise and the state key is absent from old saves.

## Equipment and facilities

- Existing that fits: a cooler, crates, and a source of water.
- Needed: seeders or shakers, trays and domes, rack shelving with LED grow lights, a germination cabinet, a knife and cutting board, a salad spinner or wash line, a chiller, and scales.

Details and planned catalog rows: [herb-and-microgreen-equipment.md](../equipment/herb-and-microgreen-equipment.md).

## Markets and buyers

- Restaurants and chefs, buying mixed trays weekly and caring about colour, taste and freshness.
- Grocery produce departments and food co-ops, with grade and shelf-life specs and cases.
- Farmers markets, CSAs and direct subscription boxes.

Grading is by colour, leaf height, stem cleanliness, uniformity and absence of seed hulls or mold. Perishability is high, the product is ready-to-eat, and a food-safety incident is existential for a small grower.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield per tray | no anchor | `estimate` | Ounces, by species |
| Price per ounce or pound | no anchor | `estimate` | Channel and grade |
| Seed cost per tray | no anchor | `estimate` | Species and sowing rate |
| Lighting energy | no anchor | `estimate` | Watts × hours |

A calibration pass must prove tray yields, prices, seed cost and energy inside sourced bands, a real contamination loss rate, and no saleable harvest from a contaminated tray.

## Data requests (external sources needed)

- ISU Extension or Iowa grower guidance for microgreen production, if published.
- Iowa grower records for tray yields, sowing rates, labour, contamination and sanitation.
- Restaurant, grocery and market prices by species and container size.
- Seed prices, LED lighting cost and energy use, and chiller costs.
- FSMA Produce Safety Rule applicability and Iowa licensing for ready-to-eat sales.

Each missing number blocks a calibration claim and keeps the enterprise `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Greenhouse climate and IPM]]`
- `[[crop-operations#Specialty post-harvest and protected cultivation]]`
- `[[marketing-channels#Direct channels]]`
- `[[machinery-labor#Labor]]`
- `[[compliance-trade#Food safety]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Microgreen enterprise" section to `lat.md/crops.md`. Do not add it to lat.md before implementation.

## Risks and open questions

- Contamination can end a business; it must be a real, visible loss.
- Market depth is small and competition in a metro can compress prices.
- Energy and labour can swallow the margin in a stacked indoor setup.
- Public data is scarce, so calibration may depend on a few growers.

1. Is a tray a row of an existing protected structure or a new enterprise state?
2. Are microgreens a catalog crop id at all, or a separate product list?
3. Does the first slice model the food-safety recall path, or only lot traceability?
4. How is natural light in a greenhouse blended with LED hours?

## Acceptance ideas

- Adding microgreen rows leaves every existing opening and golden run byte-identical, with no microgreen operation touching soil nutrient pools.
- A contaminated tray cannot be harvested as saleable and its disposal costs money.
- Lighting energy posts to utilities each night and scales with tray count.
- A harvested tray mints a chilled graded lot with a short dated shelf life, and an uncooled lot loses shelf life.
- Tray count never exceeds the published bound through a tool argument.
