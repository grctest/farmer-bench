# Stage 6 — Public sale

Check: Invoke the livestock/egg sale tool; confirm the engine-derived quote is used and caller prices rejected.

## What works

The public tool is `sell_product` (`tools/registry/markets.ts:654-659`), routed to `sellLivestockProduct` (`registry-livestock-sales.ts:356`; re-export `registry-livestock.ts:2511`) at `markets.ts:771-777`. Price starts from the catalog base (`:975-982`); caller `eggPremium`/`eggPremiumPct` are collected as ignored args (`:365-380`); cash/receivables post at `:1159-1201` and `recordSaleReputation` updates standing (`:1193-1212`).

## What is broken or missing for an AI agent

`priceCentsPerUnit` in the result is the catalog base (`:1218`), not the shell/housing-adjusted effective price, so an agent reconciling revenue/quantity may think the premium was not paid.

## How to fix

Add `effectiveUnitPriceCents = round(revenueCents / quantitySold)` to the response.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
