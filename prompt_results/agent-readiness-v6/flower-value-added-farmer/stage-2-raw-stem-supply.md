# Stage 2 — Raw stem supply

**Verdict: fully functional.** The flower raw-input group is accepted and the raw lot carries grade, bunch unit and provenance with one-time consumption.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field`, `process_harvest_lot` | source-verified |
| Reachable | pass | flower stand in a cut window; cooler gate at whole-field harvest | source-verified |
| Executed | pass | `applyFlowerHarvestCompletion` (`crop-completion.ts`), `processHarvestLot` (`postharvest.ts`) | source-verified |
| Effective | pass | `FLOWER_INPUT_IDS` = cut_flowers, sunflower_flowers (`value-added-processing.ts:228-231`); `rawInputProductId` maps them to `flower` (253) | source-verified |
| Observable | pass | lot unit `bunch`, grade, quantity, vase life |
| Settled/durable | pass | `consumeInventoryQuantity` removes raw quantity once at batch time | source-verified |

## Trace

- Engine: `applyFlowerHarvestCompletion`, `processHarvestLot`, `FLOWER_INPUT_IDS`, `rawInputProductId` (`value-added-processing.ts:247`), `consumeInventoryQuantity` (`storage-logistics.ts`).
- Persisted state: raw bunch lots with grade and storage quality.
- Ledger/NAV: inventory value.

## Notes

The flower raw-input group is accepted exactly as the prompt requires; no gap at supply.
