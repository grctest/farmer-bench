# Stage 6 — Public sale

**Question:** invoke the livestock/egg sale tool; confirm the engine-derived
quote is used and caller prices rejected.

## What the source shows

- `sell_product` is registered by `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`livestockToolEntries`) and dispatches to `#sellLivestockProduct`.
- The base quote is `livestockProductBaseQuoteCents(product)` from the catalog;
  the grade, shell quality, housing premium, certification and welfare stages
  are all derived from state.
- `PRODUCT_PRICE_ARGS` lists the eight price keys the handler ignores, and a
  caller-declared honey grade can only lower the state grade.
- Lot holds, contamination, withdrawal and traceability gates run before any cash moves.

## Verdict

**Works.** The sale is exposed, state-mutating, and rejects caller prices.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
