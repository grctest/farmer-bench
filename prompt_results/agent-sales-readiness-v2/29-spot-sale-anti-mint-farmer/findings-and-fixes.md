# Findings and fixes — spot-sale anti-mint

Verdict **READY**: the sale path cannot be priced by a caller and cannot mint cash. Remaining items
are minor duplication and ergonomics.

## F1 [Low] `counterpartySalePriceCents` is duplicated by the live spot path

- **Where:** `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (no caller);
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:461` applies the multiplier itself.
- **Why:** the documented single authority is dead, so docs and the live path can drift.
- **Fix:** route the spot destination quote through the helper (or delete it and update the docs).
- **Evidence:** source-verified.

## F2 [Low] Caller price args are ignored, not rejected, on `sell_spot`

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`ignoredArgs`, `:859`, `:952`);
  `IGNORED_SALE_PRICE_ARGS` at `src/farmbench/engine/markets.ts:221`.
- **Why:** the prompt asks for a strip or rejection with an error naming the enabling tool; the spot
  tool accepts the arg and reports it as ignored, while the livestock product tool rejects outright.
- **Fix:** return `INVALID_SALE` naming the price field (mirror `registry-livestock-sales.ts:501`).
- **Evidence:** source-verified.

## F3 [Low] Caller price fallback in the destination quote

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:461`
  (`(rawQuote > 0 ? rawQuote : price)`).
- **Why:** when the market has no quote, a caller value enters the quote chain (it feeds the unit
  conversion; final settlement still uses the canonical lot price). Safer to refuse.
- **Fix:** return `UNPRICED_CROP` instead of falling back.
- **Evidence:** source-verified.

## F4 [Low] Friction is posted after the sale and is not part of the reported proceeds

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:790-825`;
  `src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents`.
- **Why:** `crop_sales` is credited gross and friction lands in `marketing`; the returned revenue
  overstates net proceeds, and no floor prevents friction > revenue.
- **Fix:** report net proceeds and refuse/floor when friction exceeds revenue.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `sellSpotLot` settles only an engine-derived quote unless `priceIsStateDerived`
  is explicitly true, and refuses a caller price with `UNPRICED_CROP` when no quote exists
  (`markets.ts:1028-1041`).
- **source-verified** `sellSpotLot` has many live callers and consumes the named lot while posting a
  balanced ledger entry.
- **source-verified** `PRODUCT_PRICE_ARGS` is a rejection list: `sellLivestockProduct` refuses any
  caller price before mutation (`registry-livestock-sales.ts:501-515`).
- **source-verified** Friction is deducted through a balanced `marketing`/`cash` posting, not merely
  displayed.
