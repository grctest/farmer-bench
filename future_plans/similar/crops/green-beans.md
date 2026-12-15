# Green beans (crop)

Status: proposed, not implemented.
Priority: P2.
Group: similar.
Related: [vegetable-enterprise.md](../../new/crops/vegetable-enterprise.md), [sweet-potatoes.md](./sweet-potatoes.md).

## Why Iowa

Iowa grows processing green beans (snap beans for canning and freezing) on contract acreage, mainly where the processing plants and their grower networks are. It is a genuine Iowa field-crop enterprise, smaller than corn and soy but commercial, and the register rates it P2.

The benchmark can already grow a dry legume (`dry_bean`) and haul grain, but it cannot represent a perishable contract crop that must be delivered to a processor inside a narrow window. Green beans are the cleanest test of that pattern without building the whole fresh-market vegetable enterprise.

What the benchmark cannot test today: once-over machine harvest, processor grade and deductions, a delivery window measured in hours, and a crop with no on-farm storage.

## Fit with the current system

- Reuses the annual crop stand in `engine/phenology.ts` (`createCropStand`, `gddForDay`, `stageForGdd`), the field pass in `engine/agronomy.ts` (`createAgronomySystem`) and stress-limited yield in `engine/yield.ts` (`yieldPotential`, `harvestedYield`).
- Reuses planting curves `engine/timing-curves.ts` (`PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS`), harvest grading `engine/harvest.ts` (`harvestGrade`, `harvestToInventory`) and rotation memory `engine/crop-quality.ts` (`ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`).
- Reuses haul logistics `engine/crop-haul.ts` (`applyHaulWorkOrder`, `haulLoadGate`, `recordTrailerBedCleanout`) and the market/contract path `engine/markets.ts` (`sellSpotLot`) plus the specialty contract channel `[[marketing-channels#Specialty contracts]]`.
- Reuses the processing line seam `engine/value-added-processing.ts` (`PROCESSING_LINES` already has canning and freezing profiles) if the processor side is ever modelled; the farm side mainly needs delivery, not processing.
- Genuinely new: a `green_bean` id in `CROP_IDS`, a fresh-pod handling row, a once-over harvest completion with high loss, a processor contract with grade deductions and a delivery window, and a no-storage perishability clock.
- Closest existing analogue: `dry_bean`. Not a relabel: green beans are harvested immature in one pass, graded by sieve size and defects at the plant, delivered within hours, and have no dry-grain storage path.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: warm-season and frost-sensitive; well-drained loam. Irrigation protects pod quality in a dry summer. Exact water-stress bands are `estimate`.
- Calendar: plant after frost inside the window the processor sets, harvest at optimum pod size, and deliver the same day (`estimate`; the window is contract-driven).
- Nutrients and water: a legume with low N demand, moderate P/K, and moisture critical at bloom and pod set.
- Rotation, pests and disease: root rots, white mould, bean leaf beetle and aphids are the usual pressures; a multi-year rotation is expected (`estimate`). The host group likely overlaps dry bean and soybean, which an agronomist must confirm.
- Harvest form: machine picker, bulk haul, no storage. The processor washes, grades and processes.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage:
   - `catalog/schemas.ts`: append `green_bean` to `CROP_IDS` and raise `CropCatalogSchema` crop-array cardinality from 17 to 18.
   - `catalog/data/crops/green_bean.json`: GDD, planting and harvest windows, seed rate, yield ceiling, base price, flags and provenance (`estimate`/low until sourced).
   - `catalog/data/grain-handling.json`: a fresh-pod handling row with a short holding life; `catalog/data/products/seed.json`: `seed-green-bean`.
   - `catalog/data/realism/contracts_specialty.json`: a processor contract shape with grade bands and delivery windows; `catalog/data/crops/README.md`: one row.
2. Mechanics stage:
   - `engine/crop-quality.ts`: `ROTATION_INTERVAL_YEARS.green_bean` and the host group; `engine/timing-curves.ts`: planting slopes for the contract window.
   - Harvest completion: a once-over path with a processor-delivery step, reusing the harvest work order but refusing storage after harvest.
   - `engine/crop-haul.ts`: a delivery-window gate and plant queue, so late delivery earns a deduction rather than free acceptance.
   - Contract settlement: grade deductions and rejection rules through the existing contract channel.
3. Calibration stage: yield, contract price, grade deductions, harvest loss and delivery timing against ISU, USDA and processor sources; a sweep confirming that a late planting can miss the plant window and that a good year is not guaranteed.

Existing runs stay byte-identical because no opening field uses green beans, the id is appended to `CROP_IDS`, and no default contract references it.

## Equipment and facilities

- Existing: 8-row planter, pull-type sprayer, `grain_truck_25t` (a bulk bed is needed), skid loader and the trailer-bed cleanout path.
- Needed: a processor-provided or custom pod harvester, bulk trucks or carts, and a wash/grade line only if the farm packs fresh beans.
- Buildings: none for storage; cooling or shade may be needed for the short hold before delivery.
- Details belong to the vegetable equipment plan.

## Markets and buyers

- Iowa canning and freezing processors, through acreage contracts.
- A secondary fresh-market channel for small volumes at farmers markets and CSAs, but the contract is the enterprise.
- Contract terms: delivery window, grade standards (sieve size, defects, broken pods), deductions, field-to-plant hours and rejection rules.
- Perishability: the raw product is highly perishable and cannot be stored like grain.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield ceiling | no anchor | `estimate` | Needs ISU/USDA pod-yield data |
| Contract price | no anchor | `estimate` | Per tonne, with grade deductions |
| Seed cost | no anchor | `estimate` | `seed-green-bean` |
| Harvest cost | no anchor | `estimate` | Custom or processor machine |
| Delivery deduction | no anchor | `estimate` | Late or off-grade loads |

Dry bean's catalog price is a different product and is not used as a green bean value. A calibration pass must prove that modelled contract revenue, after realistic deductions, covers costs without free money.

## Data requests (external sources needed)

- USDA NASS Iowa snap bean acreage, production and value.
- Processor contract terms: price, grades, deductions and delivery windows.
- ISU Extension processing-vegetable budget.
- Pod yield, harvest loss and machine cost.
- Field-to-plant timing requirements and rejection rates.

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Yield and harvest]]`
- `[[crops#Planting timing and weather losses]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crop-operations#Crop operations]]`
- `[[crop-operations#Hauling and storage]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Specialty contracts]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`

When implemented, update those sections and add a green-bean note under harvest logistics and specialty contracts. Do not add it to lat.md before implementation.

## Risks and open questions

- Processor concentration can dominate the market, and contract terms are opaque.
- The crop is perishable; one late harvest can destroy a load.
- Grade deductions can erase the margin.
- Overlap with the vegetable enterprise must stay clean.
- Planting date and processor schedule must agree, or the season fails.

1. Is the processor contract modelled as a standing order or a one-off forward contract?
2. Does the farm own the harvester or pay the processor's crew?
3. Are fresh-market beans in scope here or only in the vegetable enterprise?
4. How is a rejected load handled: landfill, livestock feed, or forced sale?

## Acceptance ideas

- Adding green beans leaves every existing opening and golden run byte-identical.
- A harvested green bean lot cannot be stored in a grain bin; only delivery or a short hold is accepted.
- A late delivery is deducted or rejected, never silently accepted.
- Grade deductions reduce cash below the contract headline price.
- A bad planting date can make the plant window unreachable, and the failure is visible in the field observation.
