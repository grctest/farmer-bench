# Stage 2 — Cheap establishment

**Verdict: fully functional.** Cheap seed, deposit, short fill, units and direct seeding are real; skipping plugs is a supported path.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `order_input` (`inputsToolEntries`), `plant_field` (`fieldWorkToolEntries`) | source-verified |
| Reachable | pass | seed inventory or next-morning delivery; planting window and rotation gates | source-verified |
| Executed | pass | `placeInputOrder` (`input-market.ts`), `seedRateSeedsPerAcre` (`catalog/seed-populations.ts`), `requireSeedInventoryForPlantOrder`, `createPlantingWorkOrder`, `applyCropWorkOrderCompletion` | source-verified |
| Effective | pass | deposit `seedOrderDepositCents`, supplier fill `supplierOrderFill` (short fill is possible), units converted to seeds/acre; direct seeding has no transplant prerequisite | source-verified |
| Observable | pass | order result (filled, short, cost), queued planting with missing inventory, seeding rate readout | source-verified |
| Settled/durable | pass | prepaid expense then inventory lot on delivery; seed consumed by acres × rate | source-verified |

## Trace

- Tools: `order_input`, `plant_field` (`field_work`, M/A/E).
- Engine: `placeInputOrder` (`input-market.ts`), `seedOrderDepositCents`, `supplierOrderFill`, `seedRateSeedsPerAcre`, `createPlantingWorkOrder` (`registry-work-order-planting.ts`), `applyCropWorkOrderCompletion` (`crop-completion.ts`).
- Persisted state: `scheduled` input delivery, inventory seed lot, stand.
- Observation: order and work-order results.
- Ledger/NAV: deposit/prepaid, inventory, cash.
- Symbols: `bulkDiscountCents`, `CROP_STAGE_LADDER`.

## Notes

Transplants are optional (`TRANSPLANT_CROPS` includes flowers), so skipping plugs is a genuine lower-cost choice rather than an unmodeled convenience. The cheapest eligible seed is a catalog price decision, and short fills can leave the planting queued.
