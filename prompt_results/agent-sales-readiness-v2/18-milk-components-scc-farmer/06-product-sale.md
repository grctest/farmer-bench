# Stage 6 - Product sale: is the engine-derived milk quote used and are caller prices rejected?

## What the loop needs

`sellLivestockProduct` must be reachable from the public tools and settle an engine-derived milk payment that a caller cannot override.

## Source trace

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 477) is called from `sell_product` (`src/farmbench/tools/registry/markets.ts:1049`) and `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:1018`).
- The base quote is `livestockProductBaseQuoteCents(product)` handed to `settledLotPriceCents` (`registry-livestock-sales.ts:687-693`); milk's grade label is excluded on purpose.
- Caller price keys (`priceCents`, `priceCentsPerUnit`, `priceCentsPerKg`, `priceCentsPerHead`) are collected into `ignoredCallerArgs` (lines 193-201, 488-490, 1573-1575).
- Milk settlement applies the persisted lot multiplier, then dump share, then spoilage share (1261-1301).
- `milkAndBlock` and `milkOutletBlock` gate before any inventory or cash moves.

## What works

The price is engine-derived from catalog base + persisted lot quality; caller prices and caller grade/tank-temperature attestations are ignored and echoed. The requested quantity is drawn from the matching lots with book value removed.

## What is broken or missing

- No milk component/multiplier preview is returned before the sale (Stage 1), so the agent cannot reconcile `revenueCents`.
- The cold-chain gate contradiction (Stage 5) makes the returned `tankDumpShare`/`milkSpoilageShare` fields mostly zero.

## Fix

Return the pre-settlement quote (base, component multiplier, SCC discount, dump share, spoilage share) in the sale result and in observation.
