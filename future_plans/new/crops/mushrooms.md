# Mushrooms (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [mushroom-equipment.md](../equipment/mushroom-equipment.md) (planned sibling),
[vegetable-enterprise.md](./vegetable-enterprise.md) (direct-market and cold-chain patterns).

## Why Iowa

Iowa has small commercial specialty-mushroom growers serving farmers markets,
restaurants, CSAs, food co-ops and distributors, plus woodland-edge shiitake on
inoculated logs; oysters are commonly grown indoors in repurposed buildings.
It is a small specialty sector, not a broad Iowa crop, but real Iowa farming,
and the register rates it P2. Mushrooms also invert the engine's assumptions:
no soil, no photosynthesis, no GDD ladder.

What the benchmark cannot test today: substrate pasteurisation, humidity-driven
contamination, multi-flush harvest, log incubation, and a short cold chain.

## Fit with the current system

- Reuses the protected-structure and greenhouse climate seam:
  `engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#buildProtectedStructure`;
  `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate`,
  `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`, with the nightly call in
  `engine/labor-system.ts#runNightDomainPasses`.
- Reuses perishable post-harvest handling (`engine/postharvest.ts#POSTHARVEST_LINES`,
  `#processHarvestLot`) and drying via `engine/value-added-processing.ts#PROCESSING_LINES`,
  `#buildProcessingLine`, `#processValueAddedBatch`.
- Reuses direct and specialty sales (`engine/direct-channels.ts#directPremiumPct`,
  `#directSalePriceCents`, `#directCapacityRemaining`), food-safety lot identity
  (`engine/food-safety.ts#traceabilityComplete`) and storage
  (`engine/storage-logistics.ts#consumeInventoryQuantity`).
- Genuinely new: a fungal enterprise entity with substrate batches, spawn,
  inoculation, colonisation, fruiting flushes and contamination state.
- Closest existing analogue: a greenhouse transplant or cut-flower batch. It
  is not a relabel because mushrooms consume a substrate rather than soil
  nutrients, fruit repeatedly from one block, and fail through contamination.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: no field soil. Indoor rooms hold oyster mushrooms at a
  moderate temperature and high humidity; shiitake fruits cooler. Log yards
  need shade, wind protection and moisture. Bands are `estimate`.
- Calendar: indoor blocks fruit year-round on a batch schedule. Logs are
  inoculated in spring, colonise for months, and fruit in warm, wet weather,
  commonly spring and fall `estimate`.
- Nutrients and water: hardwood sawdust or straw with a bran supplement;
  block hydration and room humidity. There is no N/P/K soil budget.
- Rotation, pests and disease: competitor moulds, bacterial blotch, phorid
  flies and mites. Sanitation and pasteurisation matter more than rotation.
- Harvest form: hand-picked per flush, graded by species, cap size, firmness
  and cleanliness, chilled quickly, sold fresh by the pound or dried.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: product and species ids in `catalog/schemas.ts`; spawn and
   substrate rows in `catalog/data/products/utility.json` or a new specialty
   products file; equipment, housing and chain rows in
   `catalog/data/equipment.json`, `catalog/data/housing.json` and
   `catalog/data/chains/chains.json`, all tagged `estimate`.
2. Mechanics stage: a new `engine/mushroom-enterprise.ts` with
   `createSubstrateBatch`, `inoculateLogs`, `startFruitingRoom`, `harvestFlush`
   and `advanceMushroomNight`, plus a persisted `MushroomEnterpriseState`.
   Contamination reads room humidity, temperature and sanitation through the
   `greenhouseDiseaseFactor` shape rather than a second model. A
   `manage_mushrooms` tool covers build, inoculate, harvest, clean and dispose,
   with dry-run and typed result codes. Invariants: flush count non-negative,
   harvest never exceeds standing flush weight, substrate conserved, and no lot
   priced without a species and grade.
3. Calibration stage: flush yields, contamination rates, labour, energy and
   prices against Iowa references.

Existing runs stay byte-identical: no opening farm has a mushroom enterprise,
no default contract references a mushroom product, and the state key is absent
from old saves.

## Equipment and facilities

- Existing that fits: `skid_loader` with forks, `grain_truck_25t`, coolers.
- Needed: substrate mixer and pasteuriser or autoclave, inoculation hood,
  fruiting racks, humidifier and fans, chiller, log drill, vacuum sealer and
  dryer; plus an insulated fruiting room, substrate area, cold room and log
  yard.

Details and planned catalog rows:
[mushroom-equipment.md](../equipment/mushroom-equipment.md).

## Markets and buyers

Restaurants in Iowa's larger towns, farmers markets, CSAs and food co-ops pay
for freshness and mixed species; log-grown shiitake carries a premium.
Grocery distributors and food hubs take wholesale volume, and drying extends
shelf life. Grading is by species, cap size, firmness, colour and cleanliness.
Fresh mushrooms have a short shelf life `estimate` and must be cooled quickly.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Spawn and substrate | no anchor | `estimate` | Per bag or log |
| Fresh yield per block | no anchor | `estimate` | Multi-flush total |
| Retail price and labour | no anchor | `estimate` | Species, grade, picking |

A calibration pass must prove multi-flush yield and price inside sourced
bands, a real contamination loss rate, and no saleable harvest from a
contaminated block.

## Data requests (external sources needed)

- ISU Extension specialty-mushroom guidance, if published, and USDA NASS
  mushroom data, which may not break out Iowa.
- Iowa grower records for substrate recipes, flush yields and contamination.
- Restaurant, farmers-market and wholesale prices by species and grade, plus
  fruiting room energy, equipment costs and log yields.
- Food-safety and licensing requirements for Iowa mushroom sales.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Greenhouse climate and IPM]]`
- `[[crop-operations#Specialty post-harvest and protected cultivation]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Direct channels]]`
- `[[compliance-trade#Food safety]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Mushroom enterprise" section to `lat.md/crops.md`.
Do not add it to lat.md before implementation.

## Risks and open questions

- Contamination can wipe out a batch; it must be a real loss.
- Market depth is small, and energy, labour and food-safety liability can
  swallow a thin margin.
- Public data is scarce, so calibration may depend on a few growers.

1. Is a fruiting room a protected structure or a building with its own state?
2. Do logs and indoor blocks share one module or two?
3. Is the first slice fresh only, or fresh plus dried, and how is
   contamination seeded?

## Acceptance ideas

- Adding mushroom catalog rows leaves every existing opening and golden run
  byte-identical, with no mushroom operation touching the soil nutrient pools.
- A contaminated batch cannot be harvested as saleable, and disposal costs;
  flush yield declines and never exceeds substrate potential.
- No mushroom operation touches the soil nutrient pools.
