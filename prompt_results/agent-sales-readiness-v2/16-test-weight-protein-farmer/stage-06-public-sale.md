# Stage 6 - Public sale

Call the spot-sale tool; confirm the engine-derived quality price is
authoritative.

## Trace

`sell_spot` is registered in `sellSpotToolEntries`
(`src/farmbench/tools/registry/markets-tool-sell-spot.ts:122-132`). Caller price
arguments are rejected with `CALLER_PRICING_IGNORED` (`:100-104`, `:247-259`).
The price is the engine quote (`counterpartySalePriceCents`, `:266`) and, for a
lot, `settledLotPriceCents` (`:607`), which applies the grade haircut and the
protein-aware refusal matrix (`market-sale-paths.ts:541-548`).
`sellSpotLot` re-derives the authoritative quote and caps any price above 2x it
(`markets.ts:933-949`).

For protein specifically: `cropQualityRefusal` reads `proteinPct` only when
`grade === 'malting'` (`crop-quality.ts:2321-2348`), so a malting lot outside the
band is capped to feed; a non-malting lot's protein is ignored for pricing.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Tool | `sell_spot` | markets-tool-sell-spot.ts:126 | source-verified |
| Caller price | rejected | markets-tool-sell-spot.ts:247-259 | source-verified |
| Quote | `settledLotPriceCents` | markets-tool-sell-spot.ts:607 | source-verified |
| Protein use | only when grade malting | crop-quality.ts:2321-2348 | source-verified |
| Anti-mint | 2x cap | markets.ts:933-949 | source-verified |

## Assessment

Yes, the engine price is authoritative and caller marks cannot override it.
