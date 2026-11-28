# Stage 2 — Raw stem supply — flower value-added farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `harvest_field` | `engine/crop-completion.ts#applyFlowerHarvestCompletion` | cut stems → `bunch` lot with grade and provenance | source-verified |
| Exposed | `process_harvest_lot` | `engine/postharvest.ts#processHarvestLot` | generic graded-lot minting | source-verified |
| Effective | raw input id | `value-added-processing.ts#rawInputProductId`, `#rawLotQuantityKg` | generic raw-input resolution; no dedicated flower raw product id | source-verified |
| Settled | one-time consumption | `engine/storage-logistics.ts#consumeInventoryQuantity` | raw lot consumed once | source-verified |

## Trace

- **Exposed / reachable:** a flower bunch lot is the actual public raw supply path.
- **Executed / effective:** grade/unit/provenance persisted; raw id is generic (no flower raw SKU).
- **Settled:** one-time consumption; no runtime replay.

## Gaps

- AUD-02 (Medium) heat not flower-aware; no dedicated flower raw-input product id (generic alias only).

## Verdict rationale

Raw supply is live; "partially" reflects the generic raw-id and heat-rule gaps.
