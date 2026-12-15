# Strawberries (crop)

Status: proposed, not implemented.
Priority: P1.
Group: similar.
Related: [raspberries.md](./raspberries.md), [blueberries.md](./blueberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Strawberries are the most common Iowa berry enterprise: U-pick farms and
market growers around central Iowa, farm stands, and high-tunnel plantings
that extend the season. They are hand-harvested, highly perishable and mostly
sold direct, which makes them a sharp contrast to the benchmark's annual
commodity crops and a good first test of the perishable-fruit path.

The block system already publishes a strawberry profile, deliberately
one-year-bearing, but the benchmark cannot test today: matted-row versus
plasticulture, June-bearing versus day-neutral varieties, bloom frost and row
covers, renovation, pests and disease, picker labour, rapid cooling, U-pick
pricing or processing into jam and frozen fruit.

## Fit with the current system

- Reuses `PERENNIAL_PROFILES.strawberry` in `engine/perennial-blocks.ts` (400 chill hours, dormant days 340-60, thinning window 90-150, bearing age 1, biennial strength 0.05, target crop load 75, establishment 600,000 cents/acre, prune 12,000, thin 18,000, 14,000 lb/acre at bearing, 110 cents/lb; provisional bands).
- Reuses `FAST_BEARING_PERENNIAL_PROVISIONAL`, registered in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`, whose tolerance haircut is applied by `harvestBlock`.
- Reuses the block functions and tools (`establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, and the `*_perennial_*` tool family).
- Reuses the frost seam: `FROST_CROP_HARDINESS_C.strawberry` (-1 C, provisional) in `engine/water-rights.ts`, `blockWinterInjuryPctForCold`, and `frostHarvestGateForField` in `engine/water-operations.ts`.
- Reuses `AGRITOURISM_OFFERINGS.u_pick` and `offer_agritourism` (`engine/diversified-enterprises.ts`), and `directSalePriceCents`, `directCapacityRemaining` and `directLabourCostCents` in `engine/direct-channels.ts`.
- Reuses the cooler pattern in `engine/infrastructure-assets.ts` (`FLOWER_COOLER_BUILD_SPEC`, `flowerCoolingGate`) and the freezing and canning lines in `engine/value-added-processing.ts` (`PROCESSING_LINES.freezing`, `PROCESSING_LINES.canning`, `processValueAddedBatch`).
- Genuinely new: a variety table (June-bearing, everbearing, day-neutral), production system (matted row, plasticulture, high tunnel), renovation, bloom frost protection, berry-specific pests, picker labour and rapid cooling, and a `strawberry` alias on the processing lines.

Closest analogue: the flower enterprise, because both are perishable,
hand-harvested and cooled before a direct sale. It is not a relabel: a
strawberry planting is a multi-year bed in reality, is picked by the flat
rather than by the bunch, and the U-pick customer is a labour substitute as
well as a buyer.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained sandy loam, pH slightly acidic (estimate), raised beds common. The profile's 400 chill hours are easily met; winter crown injury and spring frost at bloom are the binding risks, with hardiness a provisional -1 C.
- Calendar: plant in spring or late summer, bloom April-May, harvest May-June for June-bearing types, or a longer window for day-neutral. Renovate after harvest (mow, narrow rows, fertilize).
- Nutrients and water: moderate nitrogen, phosphorus for roots, potassium for fruit; drip irrigation and fertigation are standard on plasticulture.
- Rotation, pests and disease: avoid land with verticillium hosts; key diseases are gray mold, red stele, verticillium wilt and anthracnose. Key pests are tarnished plant bug, two-spotted spider mite, slugs, strawberry weevil and spotted wing drosophila, plus birds and deer.
- Pollination: strawberries are self-fertile but bees and wind improve set and fruit shape; pollination is a quality factor, not a pollinizer problem.
- Harvest form: repeated hand picks every few days, flats and clamshells, then rapid cooling. U-pick shifts part of the pick to customers.

Varieties: June-bearing types such as Honeoye, Earliglow, Jewel, Allstar and Chandler, and day-neutral types such as Seascape and Albion; the Iowa mix is a data request.

## Implementation proposal

1. Data-only stage: add a code-level variety table (type, chill hours, bloom window, harvest window, fruit size, disease tolerance) and a production-system field (matted row, plasticulture, high tunnel). Add `strawberry` to the `freezing` and `canning` input aliases in `PROCESSING_LINES`, and product rows for jam and frozen berries in `catalog/data/products/manifest.json`.
2. Mechanics stage: in `engine/perennial-blocks.ts`, add variety and system selection to `establishBlock`, a bloom-frost window to `blockWinterInjuryPctForCold`, and a renovation action. Keep `bearingAgeYears: 1` as the default; a multi-season bed would need a scoring-horizon decision, not a profile override. Add rapid cooling through the cooler gate and a U-pick channel that prices picked pounds separately from farm-picked flats.
3. Calibration stage: yields per acre by system, price bands, picker productivity and pack-out loss against Iowa references.

Absent features stay byte-identical: a block with no variety or system uses
today's one-year-bearing profile and haircut.

## Equipment and facilities

Bed shaper, plastic mulch layer, transplanter, drip tape, row covers,
irrigation for frost protection, picking carts, flats and clamshells, a
forced-air or hydro cooler, and a delivery vehicle. Details and planned catalog
rows:
[orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- U-pick customers and farm stands.
- Farmers markets, CSAs, restaurants and grocery wholesale.
- Processors and on-farm jam or frozen-fruit value addition.
- Agritourism events tied to the short harvest window.

Perishability: a picked berry can lose sale value within a day without
cooling; rain during harvest is a real loss. U-pick spreads the labour but
concentrates demand into a few weeks.

## Economics

Provisional only (`estimate`): the profile's yield and price already carry the
`FAST_BEARING_PERENNIAL_PROVISIONAL` haircut and register entry, and are not
calibrated quotes. Success means the one-year planting can repay its
establishment and care inside the horizon, that cooling and picker labour are
paid, and that a wet or frosty year is a real loss. U-pick must not be free
money compared with farm-picked sales.

## Data requests (external sources needed)

- ISU Extension strawberry production publications and variety trials.
- USDA NASS Iowa strawberry acreage, production and value, where published; USDA AMS berry prices.
- Picker productivity, pack-out and U-pick pricing from Iowa farms.
- Cooling, clamshell and processing costs.
- Spotted wing drosophila and gray mold thresholds for the Upper Midwest.
- Multi-year bed yields and renovation costs, if the horizon ever supports them.

Each missing number blocks a calibration claim; the profile stays provisional.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[land-water#Irrigation hazards and frost]]`
- `[[marketing-channels#Direct channels]]`
- `[[enterprise-economics#Ancillary income]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[flowers#Cooler capacity and enterprise budget]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a strawberry subsection under the orchard section and a
note on the deliberate one-year-bearing profile. Do not add it to lat.md before
implementation.

## Risks and open questions

- A one-year profile understates real strawberry bed life; the simplification must stay disclosed.
- Frost at bloom and rain at harvest can wipe the season; the loss must be visible.
- Hand labour could dominate the agent's action budget.
- U-pick pricing is local and could be gamed if it is not capacity-limited.

1. Does the benchmark need a multi-year strawberry bed, or is one-year the right horizon simplification?
2. Should U-pick be an agritourism offering, a sale channel, or both?
3. Is cooling a shared cooler or a dedicated berry cooler?
4. Which system is the Iowa default: matted row or plasticulture?

## Acceptance ideas

- Adding the strawberry variety and processing aliases leaves every existing opening and golden run byte-identical.
- A frost at bloom reduces the harvest through the documented injury path, and row covers reduce the loss but cost cash.
- Uncooled berries lose value faster than cooled berries, and a full cooler refuses the lot.
- U-pick and farm-picked sales of the same weight settle through different prices and labour charges.
- The `FAST_BEARING_PERENNIAL_PROVISIONAL` haircut is still applied and disclosed on every harvested lot.
