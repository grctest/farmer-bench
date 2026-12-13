# Stage 4 - Engine quote

Question: trace `sellSpotLot` and `counterpartySalePriceCents` to the single authoritative per-unit price actually paid.

## Evidence chain

- `src/farmbench/engine/markets.ts#sellSpotLot` (`markets.ts:940-1217`):
  - validates quantity, paid quantity and the lot (`:975-1012`);
  - resolves `authoritativeQuote = authoritativePriceCentsPerUnit === undefined ? spotQuoteForLot(farm, lotId, COUNTERPARTY.elevator, allowOrnamental) : null` (`:1013-1016`);
  - refuses an unpriced crop with `UNPRICED_CROP` (`:1026-1030`);
  - settles `settlementPriceCents = effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived ? authoritativePriceCents : priceCentsPerUnit` (`:1031-1038`);
  - posts `cash`/`receivables` debit and `crop_sales` credit, consumes inventory (`:1052-1101`).
- `spotQuoteForLot` (`markets.ts:852`) builds one quote from market state, the lot's effective grade and buyer reputation, and `sell_spot` reuses it before settlement.
- `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:1458-1480`) applies buyer standing to the market quote, but **has no production caller** (stage 6 of the 27 audit; grep finds only its definition and public re-exports). The live standing multiplication is in the callers, e.g. `markets-tool-sell-spot.ts:452`.

## What works

The price actually paid is the engine quote for every caller that does not pass `priceIsStateDerived`. A raw caller mark cannot settle: it is replaced by `authoritativePriceCents`. A `sample`-grade lot stays at the engine quote even when a state-derived price is supplied (`:1035-1038`).

## What is broken or missing

- **`counterpartySalePriceCents` is dead.** The prompt names it as the engine quote authority, but nothing calls it; the behaviour is implemented at the call sites.
- **`authoritativePriceCentsPerUnit` is a latent bypass.** When supplied, `sellSpotLot` skips `spotQuoteForLot` entirely and, without `priceIsStateDerived`, settles the supplied value (`:1013-1038`). Today the only caller passing it is `markets.ts:240-250` with `priceIsStateDerived = true` and an engine register price, but the parameter has no state-derived guard of its own.
- `priceIsStateDerived` is a boolean contract honoured by every caller; there is no runtime proof that the supplied price came from state.

## Agent impact

No agent-reachable mint was found on spot, but the safety rests on caller discipline plus a dead helper rather than one enforced authority.

## Fix

- Delete `counterpartySalePriceCents` or make it the single quote builder used by all spot callers.
- Remove `authoritativePriceCentsPerUnit` or require it to be paired with a state-derived token (or compute the finished-good reference inside `sellSpotLot`).
- Derive `priceIsStateDerived` inside `sellSpotLot` from the quote object rather than trusting a caller boolean.
