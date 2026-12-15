# Broccoli (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [cabbage](./cabbage.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Fresh-market broccoli is a standard crop on Iowa diversified vegetable farms: CSA boxes, farmers markets, restaurants and high-tunnel plantings around Central Iowa. It is cool-season, so Central Iowa grows it in both a spring window and a fall window, and the fall crop is usually the more reliable one because summer heat loosens heads and hollows stems. Broccoli is also a garden crop; the register includes it because market farms grow it commercially at a real, if small, scale next to corn and soybeans, and because it exercises a transplanted brassica that is cut repeatedly.

What the benchmark cannot test today: a transplanted heading crop with a central cut followed by side-shoot cuts, a head grade based on diameter, tightness and colour, and a highly perishable lot that must be cooled within hours of cutting. Cabbage covers a brassica head but not the cut-and-regrow cycle.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers broccoli-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses transplant batches (`engine/transplants.ts#TRANSPLANT_CROPS`, `#raiseTransplants`, `#useTransplantBatch`, `#transplantHealthPopulationFactor`) once a `broccoli` entry exists; today only pumpkin, dry bean, potato, sugar beet and the two flower ids are transplantable.
- Reuses protected structures and climate (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES.high_tunnel`, `#protectedYieldFactor`, `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#greenhouseDiseaseFactor`) for early and late tunnel crops.
- Reuses the repeat-cut pattern (`engine/flower-contract.ts#flowerHarvestReady`, `engine/crop-zones.ts#harvestZone`), cooling gates (`engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`, `#COOLER_FULL_CODE`) and postharvest lines `hydro_cooler`, `wash_pack` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`).
- Reuses direct channels `direct_local`, `direct_csa` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Genuinely new: a head grade band, a central-head cut followed by side-shoot passes, hydro-cooling as a required gate for a highly perishable brassica, and a harvest window measured in days rather than weeks.
- Closest existing analogue: cabbage for the transplanted brassica head, and cut flowers for repeated cuts and cold chain. It is not a relabel: broccoli is knife-cut in the field, the sale unit is a head or a side-shoot bunch, and the head must be cooled immediately.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH about 6.0-6.8 (`estimate`), raised beds common; cool-season, and heat at heading causes loose heads, hollow stem and buttoning.
- Calendar: transplants raised 4-6 weeks; spring set late April to May, fall set July for September-October harvest; succession every 2-3 weeks. High tunnels pull the first cut earlier and push the last cut later.
- GDD and varieties: base 5 °C with roughly 1,200-1,500 GDD from transplant to head (`estimate`). Heading hybrids for the main crop, sprouting types for extended side-shoot harvest.
- Spacing and population: 12-18 in in-row on 30-36 in rows (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: heavy N feeder with adequate P/K and boron; steady irrigation, especially at head initiation.
- Rotation, pests and disease: rotate 3-4 years away from brassicas. Imported cabbageworm, cabbage looper, diamondback moth, cabbage aphid and flea beetle; alternaria, black rot and clubroot.
- Harvest form: hand cut the central head at target diameter, then pick side shoots every few days; heads hydro-cooled at once, trimmed and graded by diameter, tightness and colour. Unit `lb` with head and bunch packs.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `broccoli` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/broccoli.json` with GDD base 5 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `row_crop` flag and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `broccoli` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: a `broccoli` entry in `engine/transplants.ts#TRANSPLANT_CROPS`; head and side-shoot cut cycles on the flower repeat-cut pattern; a hydro-cooling gate with a short shelf life; head grade bands; repeated cuts aggregated through `engine/harvest-summary.ts#upsertHarvestSummary`.
3. Calibration stage: reference bands for yield, price, hand hours, pack-out and shrink; golden scenarios for a spring crop, a fall crop, a tunnel crop and a missed-cooling failure.

Existing runs stay byte-identical when the feature is absent: no opening field plants broccoli and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Greenhouse for transplants, transplanter, drip tape, knives, harvest crates, hydro cooler, wash/pack table and cold room.
- Existing lines that fit: `hydro_cooler`, `wash_pack`, `grader_sizer`; `high_tunnel` through `PROTECTED_STRUCTURES` for season extension.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants and food hub.
- Wholesale: grocery and co-op produce buyers and distributors; freezing only if a processing line exists.
- Grading and perishability: head diameter, tightness, colour and absence of yellowing drive price. Broccoli ages quickly and is damaged by warm storage, so cooling is part of the sale, not an optional step.

## Economics

Provisional only (`estimate`): per-acre head yield, price per pound by channel, transplant and cooling cost, hand-cut hours, pack-out loss and shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that transplant, cut and cooling labour is paid before profit.

## Data requests (external sources needed)

- ISU Extension broccoli or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage, production and price series where broccoli is reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Hydro-cooling rates, shelf life and pack-out loss for fresh broccoli.
- Spacing, population and variety trial data for Iowa.
- Side-shoot yield share and harvest interval by variety.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Greenhouse climate and IPM]]`, `[[flowers#Repeat-cut lifecycle]]`, `[[flowers#Quality, storage, and postharvest]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a broccoli note under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A hot Iowa spring can ruin the heading window; the model must show that failure rather than average it away.
- Side-shoot picking can dominate the agent's action budget.
- The sector is small; over-weighting vegetables in a Central-Iowa benchmark would be invalid.

1. Is one `broccoli` id with heading and sprouting traits enough?
2. Is the side-shoot harvest a second cut cycle or a separate pass?
3. Is hydro-cooling mandatory for broccoli while other crops use forced air?
4. Should broccoli and cauliflower share one brassica head grade model?

## Acceptance ideas

- A transplant batch with low health reduces establishment through `transplantHealthPopulationFactor`.
- A succession produces several cuts over the season, each lot with its own grade and shelf life.
- Missed cooling yellows heads and posts shrink, never free yield.
- Every existing commodity, flower and livestock golden run is byte-identical with no broccoli profile active.
