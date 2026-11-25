# Stage 3 — Parameter rejection

Caller-supplied prices are hard-rejected on the live spot path before any state mutation, which is the core anti-mint rule working. The rejection is informative but not actionable: it does not name the enabling tool, and the published schema advertises the rejected key.

## What works

- `attemptedSpotPriceArgs(input)` filters `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:91`) against the invocation (`markets-tool-sell-spot.ts:100`); any match returns `INVALID_SALE` with `rejectionCode:'CALLER_PRICING_IGNORED'`, `ignoredArgs` and `field` (`:132-144`). [[lat.md/compliance-trade#Compliance and trade integrity#Compliance and trade integrity]]
- The check runs before quote computation and inventory consumption (`:132` vs `:151+`), so a rejected call leaves state unchanged.
- Livestock product sales use the same discipline through `PRODUCT_PRICE_ARGS → INVALID_SALE` (`tools/livestock/registry-livestock-sales.ts:133-142,215-227`).
- `sign_marketing_contract` and forward/contract fee paths ignore or reject caller fee/price overrides (`marketing-contracts.ts:432-434` and sign path). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- The generated `sell_spot` schema advertises `priceCents` (`tools/input-schema-fallbacks.json`), so the tool surface contradicts the handler. (F-02)
- The rejection has no `enablingTool` and no `acceptedArgs`, so the agent must infer that only identifiers and quantity are allowed. (F-02)
- Finished-good and cull sales merely list price keys in `ignoredArgs` (`tools/registry/markets.ts:63-70,550-560`) instead of rejecting them, producing inconsistent signals. (F-06)

## How to fix

1. Exclude all price-like keys from `sell_spot`'s fallback schema via a denylist in `input-schema-fallbacks.ts`.
2. Add `acceptedArgs:['lotId','crop','quantity']` and `enablingTool:'get_spot_quote'` to the rejection data.
3. Unify rejection vs ignore behavior across all sale tools with one shared denylist and envelope.

## Evidence

`markets-tool-sell-spot.ts:100,132-144`; `engine/markets.ts:91`; `registry-livestock-sales.ts:133-142,215-227`; `tools/registry/markets.ts:63-70,550-560`; `tools/input-schema-fallbacks.json`. Probe unavailable (EIO).
