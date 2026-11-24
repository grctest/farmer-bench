# Stage 6 — Sale (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.6 asks for `sell_spot`/direct/specialty channels with grade-adjusted price and freight.

## Current state

**Works (source-verified, runtime not re-probed).** `sell_spot` settles graded lots at settled value through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; RC8), with a haul/delivery precondition (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:243`). `sell_direct` settles through direct/food-hub channels with standing-scaled premiums (`src/farmbench/tools/registry/market-channels.ts:242-347`). Delivery slots are deduped (`src/farmbench/tools/registry/storage.ts:1475-1481`).

**Broken/missing.** RC8b (Low): `sell_product` still redirects crop products to `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:597`), so a literal follower of that hint can hit a `bu`-only haul path; and `sell_direct` picks the first lot matching `productId` with no `lotId` argument (`market-channels.ts:341-346`), so a graded multi-lot root farmer cannot target a specific lot. The core `sell_spot` path is unaffected.

## Fix

Make the redirect unit-aware and add optional `lotId` to `sell_direct`, mirroring `sell_spot`. Exact fix in `findings-and-fixes.md`.

## Verdict

Root sales settle real, grade-adjusted cash; two channel/bookkeeping advisories remain.
