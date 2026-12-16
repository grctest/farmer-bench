# Stage 2 - Acquisition and planting

Verdict: **Fully functional**.

Goal: `seed-potato` and `seed-sugar_beet` catalog ids, seed units, rotation spacing, soil preparation, work-order activation and field eligibility.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Crop ids | `CROP_IDS` (`src/farmbench/catalog/schemas.ts`) closed 17-id union includes potato and sugar beet | source-verified |
| Seed | `order_input` (`inputs.ts:158`) with catalog price and delivery ETA | source-verified |
| Planting | `plant_field` -> planting work order (`createPlantingWorkOrder`); soil-temp gate (potato 7.2 C per `timing-curves.ts`), window/slopes | source-verified |
| Seed units | `seedRateSeedsPerAcre` (`catalog/seed-populations.ts`) converts lb/ac and bu/ac to seeds/ac | source-verified |
| Work order | binds machine/operator or queues with `activate_work_order` hint | source-verified |
| Eligibility | rotation acceptance is a penalty, never a refusal (`rotationAcceptance`), field must be free | source-verified |
| Recovery | `SEED_INVENTORY_SHORTAGE` alert + `NEEDS_INPUT_DELIVERY` refusal | source-verified |

## Gate Results

All applicable gates pass.

No findings at this stage.
