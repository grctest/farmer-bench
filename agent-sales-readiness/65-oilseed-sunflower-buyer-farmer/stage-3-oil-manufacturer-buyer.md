# Stage 3 — Oil-manufacturer buyer

A live ¢/lb oil buyer must pay cash for the pounds; otherwise the lot falls to a generic elevator bushel quote. There is no oil buyer channel today — the ¢/lb outcome is an artifact of the book-value cap.

## What works

- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) computes the graded market quote then returns `min(booked per-unit value, graded quote)` (`:184-198`). For a sunflower lot booked at ≈25¢/lb and a market quote of 2,000¢/bu (`:139-147`), the payable price is ≈25¢ per **lot unit (lb)**, so cash is effectively ¢/lb.
- `spotQuoteForLot` (`markets.ts:598-660`) builds that price from `marketPrice` plus the lot's `valueCents`/`grade`, and `sellSpotLot` (`markets.ts:663` onward) posts cash and debits the lot.
- `sell_direct` can route sunflower through `direct_local`/`direct_csa`/`food_hub` (`markets.json:57,71,100`) with an engine-derived premium (`market-channels.ts:760-776`), so a non-oil direct sale is possible.
- `SPECIALTY_PROGRAMME_TERMS` includes `sunflower_oil` (`specialty-contracts.ts:757-780`) with a per-bushel premium and a note that it settles on the catalog 30 lb/bu basis for pounds-denominated lots; `markets-specialty.ts:1219-1230` divides the premium by `oilseedLbPerBushel`.

## What is broken or missing for an AI agent

- **No oil-manufacturer channel.** `markets.json:4-115` has no such buyer, so there is no ¢/lb quote or named oil counterparty; `getBuyerStanding` (`buyer-standing.ts:80-125`) cannot resolve one.
- The market quote itself is bushel-denominated (`markets.ts:227-231`, 2,000¢/bu) with no unit label, so the agent cannot verify that the payable 25¢ is a ¢/lb price rather than a 25¢ accident of the cap.
- The unit correctness is incidental: if a sunflower lot's booked value were raised above 2,000 per unit, the bushel quote would become the payable price and a "pound" sale would pay 2,000¢/lb (F-02).
- `sunflower_oil` is a specialty programme, not a standing oil buyer; its premium is provisional and gated by documents (`specialty-contracts.ts:757-780`), so it cannot substitute for a regular ¢/lb outlet.

## How to fix

1. Add an `oil_manufacturer` channel with `crop_ids: ['sunflower']`, `unit: 'lb'`, a sourced ¢/lb premium and a buyer contact; route it through `sell_direct` or a dedicated handler that prices from `crop.base_price.amount_cents × (1 + premium)`.
2. Add a unit assertion at settlement: for `isOilseedWeightLot(lot)`, require the quote's unit to be `lb` and reject a bushel quote with `UNIT_MISMATCH`.
3. Publish the payable unit in `spotQuoteForLot`/`sell_direct` results.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:123-208`; `engine/markets.ts:227-231,598-663`; `catalog/data/markets/markets.json:4-115`; `engine/specialty-contracts.ts:757-780`; `tools/registry/markets-specialty.ts:1219-1230`; `engine/buyer-standing.ts:80-125`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { crop: 'sunflower', lotId: '<oilseed-lot>', quantity: 100 })` and compare `priceCentsPerUnit` to 25. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: price = min(book ≈25¢, 2,000×0.95) ≈25¢ per lb. [[lat.md/marketing-channels#Direct channels]]
