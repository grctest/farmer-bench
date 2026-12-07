# Stage 4 - Forage sale

Call `sell_forage` through the dispatcher; confirm the engine-derived quote is authoritative and a
caller-supplied price is rejected.

## Gate verdict

**Fully functional.**

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Registration | one entry, markets, phase M/A/E | `src/farmbench/tools/registry/markets.ts:628-636` | source-verified |
| Product gate | hay or silage only | `markets.ts:639-646` | source-verified |
| Quantity gate | positive `quantityKg` | `markets.ts:647-662` | source-verified |
| Lot resolution | `lotId` or first positive lot of the product | `markets.ts:663-679` | source-verified |
| Safety gates | consumption hold, lien, contract review, wet bale | `markets.ts:680-726` | source-verified |
| Engine quote | catalog x RFV x (1-spoilage), then `settledLotPriceCents` | `markets.ts:727-755` | source-verified |
| Caller price | price-like args reported in `ignoredArgs` | `markets.ts:822-829` | source-verified |
| Settlement | `sellSpotLot` posts cash | `markets.ts:800-810` | source-verified |
| Refusal | zero payable + disposal path | `markets.ts:756-771` | source-verified |

## What works

- Caller prices cannot set the price; the quote is engine-derived and the sale debits the lot and
  posts cash.
- Refusals carry a code, reason and disposal.

## What is broken

- The quote uses the catalog base price, not the live hay market, so a market move never reaches
  hay (`markets.ts:727-729`).

## Fix

Feed the market hay quote into `marketPriceCentsPerUnit` while keeping RFV and spoilage factors.
