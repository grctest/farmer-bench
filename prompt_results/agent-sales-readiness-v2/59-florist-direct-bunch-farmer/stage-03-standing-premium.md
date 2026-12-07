# Stage 3 - Standing premium

Do `directPremiumPct` and `directSalePriceCents` produce an engine-derived bunch price the sale
settles from, with standing scaling the realized premium?

## Gate verdict

**Fully functional** that the premium is live; **unverified** whether standing is applied twice is
intended.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Premium | `headline * (standing/100)` | `src/farmbench/engine/direct-channels.ts:92-98` | source-verified |
| Bunch price | `round(base * (1 + premium/100))` | `direct-channels.ts:101-112` | source-verified |
| Caller | `channelPrice = directSalePriceCents(...)` | `src/farmbench/tools/registry/market-channels.ts:1095-1099` | source-verified |
| Standing read | `getBuyerStanding(state, channelId).score` | `market-channels.ts:894-895`; `src/farmbench/engine/buyer-standing.ts:100-145` | source-verified |
| Settlement | `settledLotPriceCents(marketPriceCentsPerUnit: channelPrice, counterpartyScore: standing)` | `market-channels.ts:1100-1115`; `src/farmbench/engine/market-sale-paths.ts:614-627`, `:702-709` | source-verified |
| Premium normalization | `channelPremiumPct` clamps 0..200 | `direct-channels.ts:213-215` | source-verified |
| Catalog premium | 18% | `markets.json:106` | source-verified |

## What works

- The price is engine-derived; caller price args are echoed ignored
  (`market-channels.ts:855-865`).
- Standing scales the premium and also feeds counterparty terms.

## What is broken

- Standing enters both the premium (`standing/100`) and `reputationPriceMultiplier` in
  `applyCounterpartyTerms`, so a low-standing farm is penalized twice (F59-04). This may be
  intended, but nothing documents it.

## Fix

Document the stacking or drop one of the two standing applications.
