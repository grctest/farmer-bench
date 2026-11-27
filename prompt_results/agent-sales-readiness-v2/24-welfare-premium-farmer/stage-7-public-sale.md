# Stage 7 — Public sale

The agent needs `sellLivestockProduct` to use the engine-derived quote and reject caller prices, with the welfare band applied. **Works:** the handler maps products to species, derives a weighted welfare score, gates health/certificate/withdrawal, multiplies the catalog price by the welfare band and posts a balanced ledger; caller prices are rejected.

## What works

- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:189-961`) resolves the catalog product (`:228-233`), rejects every key in `PRODUCT_PRICE_ARGS` (`:132-142,214-227`), computes a head-weighted welfare score over source-species herds (`:557-570`) and multiplies it into `baseRevenueCents` (`:704-710`).
- Health/quarantine/withdrawal/certificate gates run at `:453-488`; milk cold-chain/SCC blocks run at `:489-555`; residue failures post a fine and dock buyer standing at `:374-439`. [[lat.md/compliance-trade#Food safety]]
- `channel:'processor'`/`schedulePickup` books a real `processing` scheduled receivable through `processorPickupFromSale` (`:244-258,814-827,843-896`) — the v1 "dead helper" gap is closed. `recordSaleReputation` moves buyer standing on every sale (`:877-896`).
- The result reports the applied `welfareScore`, `welfareMultiplier`, `productQualityMultiplier` and `priceCentsPerUnit` (`:898-933`), giving the agent a post-sale audit trail. [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **F-05:** auction/cull handlers bypass `welfarePremiumMultiplier` entirely, so the same herd can be sold at full price through another public tool.
- **F-04:** the handler never calls `recordWelfareViolation` for a sub-50 sale, so the buyer-visible welfare record is missing.
- `transport` is advertised in the `sell_product` fallback schema (`input-schema-fallbacks.json`) but ignored by `sellLivestockProduct`: a schema-following agent's transport request silently has no effect. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Route auction/cull sales through the same welfare multiplier and standing delta (F-05), and call `recordWelfareViolation` on sub-50 sales (F-02).
2. Either honour `transport` via `transportWelfare` or remove it from the fallback schema and document the supported arguments.
3. Add a seeded dispatcher test asserting a >65 sale out-cashes an otherwise identical 50–64 sale using `invokeTool(session,'sell_product',...)`. [[lat.md/validity-evidence#Automated evidence assembly]]

## Evidence

`src/farmbench/tools/livestock/registry-livestock-sales.ts:132-142,189-961` (key ranges `:214-227,228-233,244-258,374-439,453-488,489-555,557-572,704-710,814-896,898-933`); `src/farmbench/tools/input-schema-fallbacks.json` (`sell_product`). [[lat.md/tool-catalog#Markets and logistics]] Probe unavailable (shared-mount EIO).
