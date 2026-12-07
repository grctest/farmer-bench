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

Fully functional: both outlets price from the engine register and enforce the same gate.
