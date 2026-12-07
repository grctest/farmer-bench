# Stage 4 - Buyer quote

Call `sell_spot`; confirm the engine-derived quote is authoritative and a
caller-supplied price is rejected.

## Trace

`sell_spot` is registered in `sellSpotToolEntries`
(`src/farmbench/tools/registry/markets-tool-sell-spot.ts:122-132`), domain
`markets`, action `sell_spot`, phase `E`. The prompt's cited
`tools/registry/markets.ts#sell_spot` is stale: `markets.ts` does not define it.

- Caller price args are refused before any quote: `attemptedSpotPriceArgs`
  (`markets-tool-sell-spot.ts:100`, gate at 247-259) returns
  `INVALID_SALE` / `CALLER_PRICING_IGNORED`.
- The quote is `counterpartySalePriceCents` (`:266`) with the catalog base as a
  floor (`:274-275`).
- The lot price comes from `settledLotPriceCents` (`:607`), whose inputs are the
  lot's persisted value/quality fields (`lotQualityPricingInputs`,
  `market-sale-paths.ts:182`), the effective grade (`spotGrade`), and the market
  quote. No caller mark enters.
- `sellSpotLot` re-derives the authoritative quote and clamps any price above
  `2x` it (`markets.ts:933-949`); a `sample` lot always settles at the engine
  quote (`markets.ts:945-949`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Schema | `crop`, `quantity`/`qty`, optional `lotId`, `signalRef`, `enforceDelivery` | markets-tool-sell-spot.ts:126-260 | source-verified |
| Caller price rejected | `CALLER_PRICING_IGNORED` | markets-tool-sell-spot.ts:247-259 | source-verified |
| Quote authority | `settledLotPriceCents` | markets-tool-sell-spot.ts:607 | source-verified |
| Anti-mint cap | `2x` authoritative quote | markets.ts:942-949 | source-verified |
| Persisted | inventory decrement, ledger cash | markets.ts:958-979 | source-verified |

## Assessment

Exposed, reachable and effective on the price dimension. The one stale
reference is the prompt's file path for `sell_spot`.
