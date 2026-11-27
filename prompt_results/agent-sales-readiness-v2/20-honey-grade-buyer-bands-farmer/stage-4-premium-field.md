# Stage 4 — Premium field

Check: Inspect `BuyerStanding.premiumPct`; is it ever read by a price calculation, or only computed and stored?

## What works

The field is declared at `apiary-quality.ts:411-416` and set from `BUYER_BAND_PREMIUM_PCT` at `:495-499`. `buyerStandingPriceMultiplier` (`:443-454`) accepts a `premiumPct` argument and is read by `buyerChannelGate` at `:891`; that multiplier is applied to `baseRevenueCents` in the sale (`registry-livestock-sales.ts:975-982`). So the premium math is live.

## What is broken or missing for an AI agent

The **persisted field** is not the authority at sale: `sell_product` derives `buyerPremiumPct` from the recomputed band via `buyerStandingPremiumPct` (`registry-livestock-sales.ts:860-876`) and passes it to the gate; the hive's stored `premiumPct` is surfaced only in observation (`observe-views.ts:1013-1015`).

## How to fix

Make the sale read `entry.buyerStanding.premiumPct` (with band-table fallback) so a stored field cannot silently disagree with payment, or mark the field explicitly derived/advisory.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
