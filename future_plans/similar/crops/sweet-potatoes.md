# Sweet potatoes (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [horseradish.md](./horseradish.md) (root harvest/storage), [vegetable-enterprise.md](../../new/crops/vegetable-enterprise.md).

## Why Iowa

Sweet potatoes are grown on Iowa market farms and in gardens. Iowa's season is short for a tropical-origin root, so growers use early varieties, slips raised under cover, plastic mulch and sometimes high tunnels, then cure and store the roots for winter sales. The sector is small but real, and the register rates it P3.

The benchmark already has transplant batches, greenhouse climate, a root-crop storage path and direct marketing channels, but no crop that combines them. Sweet potatoes exercise a warm-season transplant, a warm curing and storage regime, hand harvest and a fresh-market grade.

What the benchmark cannot test today: a transplant-driven root crop, warm curing rather than cold cellar storage, hand lifting, and pack-out grading for direct sale.

## Fit with the current system

- Reuses transplant batches and protected structures in `engine/transplants.ts` (`raiseTransplants`, `useTransplantBatch`, `advanceTransplantNight`) and `engine/greenhouse-climate.ts` (`enableGreenhouseClimate`, `setGreenhouseClimate`, `scoutGreenhouse`).
- Reuses the annual crop stand (`engine/phenology.ts` `createCropStand`) and the field pass (`engine/agronomy.ts` `createAgronomySystem`).
- Reuses root handling: the `root_crop` flag, `store_root_crop` in `tools/registry/storage.ts`, and the potato curing shape in `engine/crop-quality.ts` (`potatoCureOutcome`, `rootHoldingDays`).
- Reuses direct sale channels `[[marketing-channels#Direct channels]]` and the market path `engine/markets.ts` (`sellSpotLot`), plus rotation memory `engine/crop-quality.ts` (`ROTATION_INTERVAL_YEARS`).
- Genuinely new: a `sweet_potato` id in `CROP_IDS`, a slip product, a curing regime at warm humid conditions (outside the 4-10 C cellar band), warm storage, a hand-lift harvest path, fresh-market grade bands and a direct sale pack.
- Closest existing analogue: potato. Not a relabel: sweet potatoes are transplanted, cured and stored warm, lifted by hand, graded for fresh market and sold direct rather than through a processor.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: warm-season and frost-sensitive; well-drained sandy loam is best. Raised beds and plastic mulch warm the soil. The Iowa season is short, so early varieties and transplanting are normal. Exact GDD is `estimate`.
- Calendar: raise slips in the greenhouse in spring, transplant after frost, and harvest before frost in the fall (`estimate`).
- Nutrients and water: low to moderate nitrogen (too much N grows vines rather than roots), moderate P/K, steady moisture, and no waterlogging.
- Rotation, pests and disease: a multi-year rotation is expected (`estimate`); root rots, wireworm and deer are pressures, and storage rots follow curing failures. The host group needs an agronomist.
- Harvest form: hand lift with a fork, grade, cure, store warm, and sell through winter.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage:
   - `catalog/schemas.ts`: append `sweet_potato` to `CROP_IDS` and raise `CropCatalogSchema` crop-array cardinality from 17 to 18.
   - `catalog/data/crops/sweet_potato.json`: a `root_crop` profile with GDD, planting and harvest windows, slip rate, yield ceiling, base price and provenance (`estimate`/low until sourced).
   - `catalog/data/grain-handling.json`: a root handling row; `catalog/data/products/seed.json`: sweet potato slips; grade and pack fields if the product schema supports them; `catalog/data/crops/README.md`: one row.
2. Mechanics stage:
   - `engine/crop-quality.ts`: `ROTATION_INTERVAL_YEARS.sweet_potato`, the host group and a curing/storability record with warm-temperature parameters.
   - `tools/registry/storage.ts`: either extend `store_root_crop` to accept a warm-cure regime or add a separate cure operation. The tool today enforces a 4-10 C, 90-95% RH cellar band, while sweet potatoes cure warm and store warmer (`estimate`; exact temperatures need ISU data). This is the main technical decision in the doc.
   - Harvest: a hand-lift completion with a high labour charge and a bruise loss, reusing root harvest settlement.
   - `engine/markets.ts` or the direct channel: a graded fresh-market pack (`US No. 1`, jumbo, cull) with the existing direct sale paths.
   - `engine/field-history.ts`: decide whether a sweet potato season carries a plow obligation (open question; the root is shallower than sugar beet's).
3. Calibration stage: yield, pack-out, price, curing and storage losses, and labour hours against ISU trial and market data; a sweep confirming that a curing failure is expensive and that a good year is not guaranteed.

Existing runs stay byte-identical because no opening field uses sweet potatoes, the id is appended to `CROP_IDS`, and no default market references it.

## Equipment and facilities

- Existing: `skid_loader` with forks, tractors, `grain_truck_25t`, and the direct sale tools.
- Needed: a transplanter, plastic mulch layer, hand forks, crates, a curing room and a heated storage room with humidity control, plus a grading table. The transplanter and mulch layer are gaps in `catalog/data/equipment.json`.
- Buildings: curing and storage rooms sized in tonnes or crates, with energy costs for heat and ventilation.
- Details belong to the vegetable equipment plan.

## Markets and buyers

- Farmers markets, CSAs, food hubs and grocery co-ops.
- Restaurants and direct wholesale, plus strong Thanksgiving and holiday demand.
- Grading: `US No. 1`, jumbo and cull; appearance and firmness matter.
- Perishability: moderate if cured and stored correctly, poor if not. Storage allows selling through winter, a real advantage over many vegetables.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield ceiling | no anchor | `estimate` | Needs ISU trial data |
| Base price | no anchor | `estimate` | Fresh-market, graded |
| Slip cost | no anchor | `estimate` | Greenhouse-raised |
| Labour | no anchor | `estimate` | Hand harvest and grading |
| Storage energy | no anchor | `estimate` | Warm storage is a cost |

A calibration pass must prove yield, pack-out and price inside an ISU or market band, that storage shrink and energy are paid, and that the crop is not a free-money enterprise on borrowed labour.

## Data requests (external sources needed)

- ISU Extension sweet potato variety trials, yield and maturity data.
- Curing and storage temperature/humidity specifications and shrink rates.
- Market prices for graded fresh sweet potatoes at Iowa outlets.
- Slip production cost and transplant labour.
- Hand-harvest and grading labour hours.
- Storage energy costs.

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Yield and harvest]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Nutrients and fertilizer]]`
- `[[crop-operations#Hauling and storage]]`
- `[[crop-operations#Quality grading]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`

When implemented, update those sections and add a sweet-potato note under transplants, curing and storage. Do not add it to lat.md before implementation.

## Risks and open questions

- Curing failure leads to storage rot and total loss.
- Warm storage uses energy and needs careful control.
- The Iowa season is short; a late planting can lose the crop.
- Hand labour is heavy and competes with other enterprises for owner hours.
- The warm storage regime conflicts with the existing cold cellar design.
- The market is small and local.

1. Extend `store_root_crop` with a warm-cure mode, or add a separate curing operation?
2. Does a sweet potato season carry a plow obligation like potato?
3. Is it a catalog crop or part of the vegetable enterprise?
4. Is harvest always hand labour, or is a mechanized lifter modelled later?

## Acceptance ideas

- Adding sweet potatoes leaves every existing opening and golden run byte-identical.
- A slip batch can be raised in the greenhouse and planted into a selected field only after the batch is ready.
- An uncured lot cannot enter long storage; a poorly cured lot shrinks or rots.
- A harvested lot is graded into saleable packs and culls, and culls are disposed of at a cost.
- Storage energy is charged, so holding roots through winter is a real decision.
