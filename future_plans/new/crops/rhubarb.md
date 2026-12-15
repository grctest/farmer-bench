# Rhubarb (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [asparagus.md](./asparagus.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Rhubarb is a hardy perennial grown in Iowa gardens, on U-pick farms, at farm stands and by market growers who sell stalks in spring. It is also a processing crop: pies, jam, sauce and frozen packs absorb the glut that fresh sales cannot. The plant is long-lived and cheap to keep once established, which makes it a natural companion to perennial asparagus on the same Central-Iowa ground.

What the benchmark cannot test today: a perennial vegetable harvested in a short spring window, a forcing operation that produces stalks out of season, and a processing path that turns a perishable stalk into a shelf-stable product. Asparagus (planned sibling) would share the perennial-vegetable frame, but rhubarb adds forcing and processing.

## Fit with the current system

- Shared lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers rhubarb-specific agronomy, forcing, windows, yields and markets.
- Reuses the perennial block seam: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `establishBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView` and `PERENNIAL_RUN_HORIZON_YEARS`.
- Reuses protected cultivation for forcing (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `buildProtectedStructure`, `frostBufferC`, `advanceProtectedNight`), or a new forcing-shed structure if a dark warm house is too different from a tunnel.
- Reuses the canning line (`engine/value-added-processing.ts#PROCESSING_LINES.canning`, `PRODUCE_INPUT_IDS`) for jam and sauce, and the freezer line for frozen packs once `rhubarb` is an accepted produce input.
- Reuses direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`) and the cooler lines in `engine/postharvest.ts#POSTHARVEST_LINES`.
- Genuinely new: a petiole-only harvest (leaves are toxic), a forcing cycle with its own structure and timing, and a spring window that ends when stalk quality declines.
- Closest existing analogue: strawberry in `PERENNIAL_PROFILES` as a short-lived hand-harvested perennial, with asparagus as the sibling perennial vegetable. It is not a relabel because rhubarb is cut by the stalk, forced indoors, and processed into jam rather than sold as fruit.

## Agronomy or husbandry requirements

- Ground and climate: deep, fertile, well-drained loam; pH around 6.0-6.8 (`estimate`); full sun; winter-hardy in Central Iowa with crowns surviving decades.
- Calendar: plant crowns in spring; no harvest in year one, light harvest in year two, full harvest from year three (`estimate`). Spring harvest runs April into June and stops so the plant can rebuild. Forcing pulls crowns in late winter and produces stalks in a dark, warm house weeks before field harvest.
- Nutrients and water: manure or compost and moderate N; steady moisture; a summer mulch helps crowns survive heat.
- Rotation, pests and disease: crown rot, leaf spot and rhubarb curculio; divide crowded crowns every several years. The bed is not rotated, so a failed crown is a long-term loss.
- Harvest form: pull or cut petioles by hand, leave the crown, trim and discard leaves, bunch or box, cool; forcing yields pale tender stalks at a premium.
- Varieties: red-stalked types for market colour, green types for vigour and processing.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add a perennial vegetable profile for rhubarb and a handling entry for petioles. Extend the perennial profile table in `engine/perennial-blocks.ts` (or a parallel vegetable table) and add `rhubarb` to the canning line's produce input set. No opening state change.
2. Mechanics stage: establishment-year gating, a spring stalk window with a stop date, a forcing structure and cycle, and a processing batch that consumes fresh stalks. Reuse `perennialBlockFactor` for care effects and the existing canning line for jam.
3. Calibration stage: yield, price, forcing premium and processing margin bands; golden scenarios for an over-harvested first year, a forcing cycle and a jam batch.

Existing runs stay byte-identical when the feature is absent: no opening farm has a rhubarb block or forcing structure.

## Equipment and facilities

- Crown planter, mower, harvest knives, crates, cooler and a forcing house with heat and darkness control.
- Existing: `hydro_cooler` or `forced_air_cooler` (`engine/postharvest.ts#POSTHARVEST_LINES`) and the canning line in `engine/value-added-processing.ts`.
- Planned catalog rows and capacities: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants and farm stands.
- Processing: pie and jam makers, frozen-food buyers, on-farm canning; wholesale: food hub and grocery produce buyers.
- Grading and perishability: stalk colour, tenderness and freshness matter; stalks are perishable within days, while jam and frozen packs store. Forcing gives an early premium market before field rhubarb is available.

## Economics

Provisional only (`estimate`): stalks per crown, crowns per acre, price per pound, forcing premium, hand-harvest hours, processing yield and jam price. No number is calibrated. A calibration pass must show that the bed's long life is worth its establishment cost and that processing absorbs the glut at a real margin rather than a subsidized one.

## Data requests (external sources needed)

- ISU Extension rhubarb production publication and enterprise budget.
- USDA NASS Iowa rhubarb acreage and value where reported.
- USDA AMS farmers-market and terminal-market rhubarb prices.
- Forcing yields, costs and premium prices; jam and frozen-pack processing yields and prices.
- Establishment-year yields and bed life.

Each missing number blocks a calibration claim: without them the doc stays a proposal with `estimate` anchors.

## lat.md call-outs

Existing: `[[crops#Orchard and perennial husbandry]]`, `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[crop-operations#Value-added processing]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add rhubarb to the "Perennial vegetables" subsection proposed for `lat.md/crops.md` and a note under protected cultivation. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- The oxalic-acid leaves are toxic, so the harvest path must never let leaves into a food lot.
- Forcing is energy-intensive; a warm winter or cheap field rhubarb can erase the premium.
- Processing capacity and food-safety rules for jam are real constraints, and the enterprise is small.

1. Is forcing a protected structure, a dedicated shed, or a processing line?
2. Does rhubarb need its own perennial profile family or can it share the asparagus table?
3. Is jam a canning-line recipe or a dedicated processing line?
4. How is the spring stop date enforced?

## Acceptance ideas

- A first-year rhubarb block refuses harvest, and leaves can never become a saleable lot.
- A forcing cycle produces stalks only inside its window and charges energy.
- A jam batch consumes fresh stalks and mints a shelf-stable finished good.
- Every existing golden run is byte-identical with no rhubarb profile active.
