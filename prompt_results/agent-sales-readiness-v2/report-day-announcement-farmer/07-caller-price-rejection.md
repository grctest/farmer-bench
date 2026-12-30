# 7. Caller-price rejection

**Question:** can the agent sell at the engine-derived post-report quote, with any forged caller price rejected?

## Verdict

**Works.** `sell_spot` rejects caller-supplied price arguments before any state change with `INVALID_SALE` / `CALLER_PRICING_IGNORED`, and the legitimate sale settles through the engine's post-report quote. The direct engine path also ignores a caller price unless the sale is explicitly marked state-derived.

## Source path (source-verified)

- `sell_spot` definition: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:123` (phase `E`).
- Caller price rejection: `markets-tool-sell-spot.ts:243-254` — `attemptedSpotPriceArgs(input)` returns before the sale; result data carries `rejectionCode: 'CALLER_PRICING_IGNORED'`, `ignoredArgs`, and `field`.
- Engine quote: `marketPrice(state.market, crop)` at `markets-tool-sell-spot.ts:260-264`; the lot-level quote goes through `settledLotPriceCents` at `markets-tool-sell-spot.ts:632` (same pricing chain as `get_spot_quote`).
- Direct engine path: `sellSpotLot` (`src/farmbench/engine/markets.ts:891-...)` calls `settledLotPriceCents` with `priceIsStateDerived` gating any caller price.
- Read-side quote: `get_spot_quote` (`src/farmbench/tools/registry/quotes.ts:110-160`) returns the authoritative pre-sale quote and points at `sell_spot`.

## Fixed-seed probe (`--seed 1`)

From `probe-dispatcher-report-sale.ts`, after the day-90 report was applied and the session reached day-91 evening:

```json
"callerPriceRejection": {
  "code": "INVALID_SALE",
  "rejectionCode": "CALLER_PRICING_IGNORED",
  "ignoredArgs": ["priceCents"],
  "cashUnchanged": true
}
```

The forged call passed `priceCents: 999999`; the engine quote for the lot was 460–469c and cash did not move. The follow-up legitimate sale returned `OK`, `effectivePriceCentsPerUnit: 460` (seed 1 / book 460) or `469` (book 600), `grossRevenueCents` matching the engine quote, and the ledger balanced.

## Caveats

- **Two meanings of `priceCentsPerUnit`.** `get_spot_quote` returns `priceCentsPerUnit: 460` (settled/book-capped) alongside `marketPriceCentsPerUnit: 469`; `sell_spot` returns `priceCentsPerUnit: 469` (raw quote) and `effectivePriceCentsPerUnit: 460` (settled). An agent that compares the same field name across the two tools will mis-read the report effect (finding F4).
- The `CALLER_PRICING_IGNORED` guard runs before the engine quote and before the sale path, so an attempted forged sale is a hard rejection, not a warning.

## Evidence class

`runtime-probed` (seed 1 forged and legitimate dispatcher sale) + `source-verified` (`sell_spot`, `sellSpotLot`, `get_spot_quote`).
