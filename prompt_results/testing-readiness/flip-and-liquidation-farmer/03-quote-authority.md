# Quote authority for the final sale

## What the design promises

- `lat.md/events-markets.md#Markets and prices`: `sell_spot` settles the explicitly graded lot by id through `sellSpotLot`; the caller price settles at the authoritative grade-adjusted quote unless the caller marks it engine-derived.
- `lat.md/crops.md#Engine-authoritative settlement`: caller prices never change cash; a grade downgrade always cuts payable cash.

## What the code does (source-verified)

- `src/farmbench/engine/markets.ts#sellSpotLot` (932-...): `authoritativeQuote = spotQuoteForLot(farm, lotId, COUNTERPARTY.elevator, allowOrnamental)` unless an `authoritativePriceCentsPerUnit` is supplied. `settlementPriceCents = (effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived) ? authoritativePriceCents : priceCentsPerUnit`.
- `priceIsStateDerived` is a positional boolean, not a tool argument. The only tool call sites that pass `true` are:
  - `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (769-790), where `effectivePrice` comes from the canonical lot quote plus the bounded advice stage (`ADVICE_SALE_PRICE_CAP_BPS` = 100 bps, i.e. at most 1%);
  - `src/farmbench/tools/registry/markets.ts` (241-255) for finished goods with a register price passed as `authoritativePriceCentsPerUnit`.
- Every other `sellSpotLot` caller (lease crop-share, market-system expiry, contract delivery, community donation, logistics settlement, market channels) leaves the flag false or passes its own engine reference.

## Verdict

PASS. An agent cannot set a caller price: the flag is handler-owned, the advice multiplier is capped at 1%, and sample-grade lots always settle at the engine quote. No path was found where a forged final price raises settlement or a NAV bucket.
