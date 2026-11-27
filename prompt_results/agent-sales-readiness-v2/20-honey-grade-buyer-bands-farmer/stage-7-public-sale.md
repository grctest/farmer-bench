# Stage 7 — Public sale

Check: Call the honey sale tool; confirm the engine-derived quote is used and caller prices rejected.

## What works

The public dispatcher tool is `sell_product` (`tools/registry/markets.ts:654-659`), routed through `withPersistedResidueResults` and `sellLivestockProduct` (`:758-777`). Price is catalog-based (`:975-982`); caller grade/standing/delivered-contract arguments are ignored (`registry-livestock-sales.ts:363-380`); cash/receivables post at `:1159-1201` and `recordSaleReputation` updates standing (`:1193-1212`).

## What is broken or missing for an AI agent

The returned `priceCentsPerUnit` is the catalog base (`:1218`), while `buyerStandingPremiumPct`, `honeyBuyerPriceMultiplier` and `honeyGradeMultiplier` are reported separately (`:1238-1246`) — the agent must combine them itself.

## How to fix

Add an `effectiveUnitPriceCents` field computed from `revenueCents / quantitySold`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
