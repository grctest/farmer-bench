# Stage 5 - Seed path: is seed buy-only with no revenue counterpart?

## Intended

Seed should be a purchased input, with `seedOrderDepositCents` part of the order economics, and no seed sale tool.

## Source

- `seedOrderDepositCents` (`input-market.ts:314-321`) = 0 for non-seed, else `max(1, round(cost * SEED_ORDER_DEPOSIT_PCT))`. Live caller: `placeInputOrder` (`input-market.ts:1010`), which returns it as `depositCents` - the non-refundable share inside the prepaid total; the order posts the full `costCents` to cash.
- Seed is explicitly not sellable: `byproductSaleGate` (`diversified-enterprises.ts:304-320`) returns `NOT_SELLABLE` for `isSeedProductId`, reason "seed is an input lot, not a marketable harvest lot", `enablingTool: 'order_input'`. Live callers: `market-system.ts:1551` (Night fills), `tools/registry/markets-specialty.ts:915` (specialty settlement), `tools/registry/market-channels.ts:475`.
- `order_input` (`tools/registry/inputs.ts`) is the buy tool; no tool sells seed.

## Assessment

Works as designed: seed is cost-only, the deposit is a readout not an extra debit, and a cancellation forfeits it as the restocking fee (`input-market.ts:392-514`, `depositForfeitedCents`). Every sale outlet refuses seed lots with a recovery tool. No phantom revenue and no finding.

Runtime: not re-probed.
