# Lettuce and greens (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Head lettuce, leaf lettuce, spinach and kale are core crops on Iowa market farms: they fill CSA boxes, farmers markets and restaurant orders, and high tunnels carry salad greens through much of the winter in Central Iowa. Succession planting every one to two weeks keeps supply steady in spring and fall, when Iowa's cool weather suits them. They are also garden crops, but the register includes them because market farms and winter salad operations grow them commercially at a real, if small, scale.

What the benchmark cannot test today: a short-cycle succession crop, cut-and-come-again harvest, a blended salad-mix pack from several crops, and a cold chain measured in days rather than weeks. The vegetable umbrella covers lots and buyers; greens add the fastest perishability in the catalog and a winter high-tunnel regime.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers lettuce, spinach and kale agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and planting windows in `engine/timing-curves.ts`.
- Reuses high tunnels and greenhouse climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#protectedYieldFactor`, `#frostBufferC`; `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#greenhouseDiseaseFactor`) for winter greens.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`) for head lettuce.
- Reuses the repeat-cut settlement pattern (`engine/flower-contract.ts#flowerHarvestReady`, `engine/crop-zones.ts#harvestZone`) for cut-and-come-again, and cold-chain gates (`engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`, `#COOLER_FULL_CODE`).
- Reuses postharvest `wash_pack` and `hydro_cooler` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct buyers `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`).
- Reuses the canning and freezing input gate (`engine/value-added-processing.ts#PROCESSING_LINES.canning`, `.freezing`), which already list `lettuce`.
- Genuinely new: a succession plan of many short plantings, baby-leaf multi-cut, a salad-mix blend pack that combines lots from several crops, a bolting trigger driven by heat and daylength, and a shelf life of days.
- Closest existing analogue: cut flowers for repeat cuts and cold chain. It is not a relabel: a leaf cut regrows differently, the product is a washed food with a very short life, several crops blend into one sale unit, and bolting ends the harvest rather than pausing it.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam with high organic matter, pH about 6.0-6.8; cool-season; raised beds and drip common; spinach and kale tolerate more frost than lettuce.
- Calendar: successions from late February through April and again in August-September; harvest May-June and September-November; high-tunnel plantings carry winter and early spring. Heat and long days end the spring run.
- GDD and varieties: base about 4.4 °C (`estimate`); lettuce matures in roughly 45-70 days, spinach and kale faster or slower by type. Head types (romaine, butterhead, leaf), spinach, curly and lacinato kale, and mustard greens for blends.
- Spacing and population: head lettuce about 10-12 in, leafy lettuce 6-8 in, kale 12-18 in, spinach in dense rows (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: moderate N with steady moisture; tipburn from calcium stress in heat; avoid surplus N that makes soft, short-lived leaves.
- Rotation, pests and disease: rotate away from lettuce and other Asteraceae for spinach and kale separately. Aphids, flea beetle, slugs and cutworms; downy mildew, bottom rot and damping off; high-tunnel aphids and whitefly under humid conditions. Bolting from heat is the main quality loss.
- Harvest form: whole heads cut, or cut-and-come-again leaves, or baby leaf; washed, spun, quickly cooled, and packed; unit head, `lb` and bag; salad mix blends several crop lots.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `lettuce`, `spinach` and `kale` to `CROP_IDS` in `catalog/schemas.ts` with one JSON profile each in `catalog/data/crops/`, carrying GDD base 4.4 °C, spring and fall windows, `yield_ceiling`, `base_price` in cents/lb or cents/head, a null `pollination_effect` and provenance tags. Add seed population bands, handling rows, seed products and market crop lists. No engine change.
2. Mechanics stage: a lettuce entry in `TRANSPLANT_CROPS`; a succession plan that books repeated short plantings; multi-cut harvest with a bolting gate; a salad-mix blend pack that draws from several lots with a combined label; hydro-cooling and a days-long shelf life. Keep commodity harvest byte-identical when these profiles are absent.
3. Calibration stage: reference bands for yield, price, succession timing, pack-out and shrink; golden scenarios for a spring succession, a winter tunnel run and a bolted crop.

Existing runs stay byte-identical when the feature is absent: no opening field plants these crops and no contract references them.

## Equipment and facilities

- Seeder, transplanter, drip tape, harvest knives, wash/pack line with spinner, hydrocooler, cold room and delivery vehicle.
- Existing structures and lines that fit: `high_tunnel`, `wash_pack`, `hydro_cooler`, `grader_sizer`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA, farmers markets, restaurants, food hub.
- Wholesale: grocery and co-op produce buyers, distributors; processing: canning and freezing lines exist but are unlikely outlets.
- Grading and perishability: freshness, leaf quality and bag weight drive price; shelf life is only a few days, so cooling, delivery timing and a missed harvest matter more than for any other crop.

## Economics

Provisional only (`estimate`): per-cutting yields, price per head, pound and bag, seed and transplant cost, hand hours, pack-out and shrink. No number is calibrated. A calibration pass must fit an ISU Extension greens budget and show that succession labour and cooling are paid before profit.

## Data requests (external sources needed)

- ISU Extension lettuce, spinach and kale budgets and high-tunnel guidance.
- USDA NASS Iowa vegetable series where greens are reported.
- USDA AMS farmers-market and terminal-market prices.
- Winter high-tunnel yield and light data for Iowa.
- Bolting thresholds by type, and postharvest life at different temperatures.
- Salad-mix pack-out and blend ratios.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Greenhouse climate and IPM]]`, `[[flowers#Repeat-cut lifecycle]]`, `[[flowers#Quality, storage, and postharvest]]`, `[[crop-operations#Quality grading]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a winter-greens note under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- Days-long shelf life can make one missed delivery a total loss; that must be legible.
- Succession bookkeeping can flood the action budget with many tiny plantings.
- A blend pack that mixes crops could double-count lot value if not modelled as one finished good.
- The sector is small; over-weighting it in the benchmark would be invalid.

1. Are lettuce, spinach and kale separate ids or one `greens` id with variety traits?
2. Is salad mix a pack of several lots or its own finished-good product?
3. Is bolting a harvest gate, a quality haircut, or both?
4. How many successions should a default plan book before it becomes noise?

## Acceptance ideas

- A spring succession yields a steady series of small lots rather than one glut.
- A heat spell bolts lettuce and drops its grade before harvest.
- Salad mix draws from several lots and settles once, without double-counting.
- Missed cooling shortens shelf life and posts shrink, never free yield.
- Every existing golden run is byte-identical with no greens profile active.
