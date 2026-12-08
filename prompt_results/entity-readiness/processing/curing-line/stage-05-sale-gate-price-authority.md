# Stage 5 - Sale gate and price authority

`finishedGoodPriceCentsPerKg` (3,000 c/kg for curing) and `finishedGoodSaleGate` are the only price/gate authority; both `sell_direct` and `sell_product` ignore caller prices.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `sell_direct` | finished price/gate | `src/farmbench/tools/registry/market-channels.ts:809-827` | Pass |
| Exposed | `sell_product` | `sellFinishedGoodLot` | `src/farmbench/tools/registry/markets.ts:145-250,853-887` | Pass |
| Effective | price | `finishedGoodPriceCentsPerKg` | `value-added-processing.ts:206-214` | Pass |
| Effective | gate | `finishedGoodSaleGate` | `value-added-processing.ts:434-469` | Pass |
| Effective | caller-proof | price args echoed ignored | `market-channels.ts:855-859`; `markets.ts:833-837` | Pass |

## Trace

- Price is derived from `PROCESSING_LINES[kind].salePriceCentsPerKg` keyed by the `processed_` product id (`value-added-processing.ts:206-214`).
- `finishedGoodSaleGate` blocks `EXPIRED_PRODUCT` for a spoiled batch, `TRACEABILITY_INCOMPLETE` without a source lot/traceability, and `WITHDRAWAL_ACTIVE` (`value-added-processing.ts:434-469`).
- `sell_direct` calls the gate for finished goods and returns specific codes (`market-channels.ts:809-827`).
- `sell_product` routes `processed_*` to `sellFinishedGoodLot`, which re-checks the gate, lien and lineage before settling at the register price (`markets.ts:176-231`).

## Verdict

**Corrected (enhancement pass): Fully functional -> Partially functional.** Both outlets ignore caller prices and enforce the same gate, but they do **not** both price from the register: `sell_direct` caps the payable price at the lot's book value (`src/farmbench/engine/market-sale-paths.ts:687-690` via `src/farmbench/tools/registry/market-channels.ts:1054-1055`, `:1100-1135`). At `graded-carcass` ≈ 463 ¢/kg raw, book/kg ≈ 1,406 ¢ against the 3,000 ¢ register. See NEW-01 in `findings-and-fixes.md`.
