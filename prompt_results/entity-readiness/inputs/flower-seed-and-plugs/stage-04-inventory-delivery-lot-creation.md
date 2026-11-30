# Stage — Inventory, delivery and lot creation — Flower seed and plug SKUs — Fully functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Unique ordered seed lot minted on delivery | SV | `input-market.ts#mintOrderedSeedLot:477` | PASS |
| In-transit cash reconciles | SV | `input-market.ts#inputOrdersInTransitCents` | PASS |
| Cancel rolls back without minting | SV | `input-market.ts#cancelInputOrder` | PASS |
| Lot carries crop identity for plant order | SV | `productId seed-<cropId>; registry-work-order-planting.ts:905-914` | PASS |

## Complete trace

- **Tool**: `order_input`, cancel path, delivery Night system.
- **Schema**: orderId becomes lotKey; quantity/price/identity persisted from order.
- **Availability**: Cancellation available while in transit with a specific code.
- **Handler**: Delivery calls `mintOrderedSeedLot` once per order; cancellation refunds deposit.
- **Mutation**: Inventory lot persisted with unique lotKey; no lot on cancelled order.
- **Night**: Delivery due orders processed in the Night path.
- **State**: Lot quantity, productId and value persist; id uniqueness guarded.
- **Observation**: Inventory and on-order views disclose lot identity and value.
- **Ledger**: One cash-on-delivery posting; cancellation refunds once.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
