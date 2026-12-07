# Stage 1 — Orientation

Does `buildObservation` surface saleable young-stock animals and their catalog product ids?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Saleable inventory slice | `observe-views.ts` `slices.saleableLots` (789-794) | source-verified | Works |
| Weaned head premium | `observe.ts` (603, 634) `weanedHeadPremiumCents` | source-verified | Works |
| Young-stock product id on sale gate | `livestock-sale-gate.ts` `weanedCalfProductId` (426) | source-verified | Works |
| Product id per saleable lot | `observe-views-slices.ts` `saleableLots` key (53) | source-verified | Works |

## Trace

Inventory lots (including weaned young-stock lots minted by the processing/weaning path) appear in `saleableLots` with their product id; the herd sale gate publishes `weanedCalfProductId = weanedSaleProductId(species)` so the agent can see which product a weaned cohort will settle as.

## Agent view

- **Works:** a young-stock lot and its product id are observable before sale.
- **Broken:** the observation does not itself attach the engine's payable quote per young-stock lot; the agent must call the sale/quote path.
- **Fix:** add the settled quote and the species mapping to the saleable-lot projection.
