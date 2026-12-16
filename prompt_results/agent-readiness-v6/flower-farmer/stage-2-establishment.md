# Stage 2 — Establishment

**Verdict: fully functional.** Seed/plug purchase, transplant batches (flowers included), planting and stand creation are wired.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `order_input`, `raise_transplants`, `plant_transplants`, `plant_field` | source-verified |
| Reachable | pass | crop must be in `CROP_IDS`, seed in inventory or next-morning delivery; planting window/rotation gates apply | source-verified |
| Executed | pass | `createPlantingWorkOrder` (`registry-work-order-planting.ts`), `applyCropWorkOrderCompletion` (`crop-completion.ts`), `createCropStand` (`phenology.ts`) | source-verified |
| Effective | pass | `TRANSPLANT_CROPS` includes `cut_flowers` and `sunflower_flowers` (`transplants.ts:51-66`); flower stand carries a cutting plan | source-verified |
| Observable | pass | queued vs OK, missing inventory, window refusals | source-verified |
| Settled/durable | pass | seed units consumed, stand persisted | source-verified |

## Trace

- Tools: `order_input`, `raise_transplants`, `plant_transplants`, `plant_field` (`field_work`, M/A/E).
- Engine: `varietiesForCrop`, `seedRateSeedsPerAcre` (`catalog/seed-populations.ts`), `TRANSPLANT_CROPS` (`transplants.ts:18`), `createPlantingWorkOrder`, `applyCropWorkOrderCompletion`, `createCropStand` (`phenology.ts`).
- Persisted state: `cropStand` with flower cutting state (`createFlowerCuttingState` rejects a non-positive cut count or empty window).
- Observation: work-order status and field stand.
- Ledger/NAV: seed and transplant cost, work-order fuel/wages.
- Symbols: `flowerCutWindowAllows`, `FlowerCuttingState`.

## Notes

A flower stand cannot be created without a valid cutting plan, and the transplant window/cost are catalog-driven. Next-morning seed delivery is the standard input path.
