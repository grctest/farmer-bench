# Stage 3 - Parameter rejection

Does the sale schema strip or reject a caller `priceCents` or quote field, with an error naming the enabling tool?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Rejected price aliases | `IGNORED_SALE_PRICE_ARGS` [[src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS]] (markets.ts:156-168): `priceCents`, `price`, `priceCentsPerUnit`, `salePriceCents`, `premiumCents`, `underlyingPriceCents`, `markCents`, ... | source-verified | Complete set |
| Rejection in handler | markets-tool-sell-spot.ts:247-259 returns `INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'`, `ignoredArgs`, `field`, `reason` | source-verified | Rejects |
| Schema surface | `input-schema-fallbacks.ts:7` imports `IGNORED_SALE_PRICE_ARGS`; fallback schema admits the keys so the handler can report them | source-verified | Admitted then rejected |
| Naming the enabling tool | data payload at 250-257 has no `enablingTool` | source-verified | **Gap (Low)** |

## Trace

The handler rejects any caller price alias *before* quantity, quote, lot lookup or ledger posting, so a supplied price can never reach settlement. Because the schema admits the aliases, an agent gets an explicit `CALLER_PRICING_IGNORED` rather than a silent strip.

## What is broken/missing

The error does not name the enabling tool that produces the authoritative price. An agent is told the price is engine-controlled but not where to read it. Fix and regression in [findings-and-fixes.md](./findings-and-fixes.md#s29-1).
