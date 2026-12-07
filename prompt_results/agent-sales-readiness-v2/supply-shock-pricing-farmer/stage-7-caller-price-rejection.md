# Stage 7 - Caller-price rejection

Is a caller-supplied shocked price rejected in favour of the engine-derived quote?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| `order_input` handler | computes everything engine-side, passes no caller price | `src/farmbench/tools/registry/inputs.ts:395-418` |
| Price authority | `placeInputOrder` derives unit price from catalog/shock/macro/standing | `src/farmbench/engine/input-market.ts:751-802` |
| Caller stock arg | ignored and reported in `ignoredArgs` | `input-market.ts:681-682`, `:1020` |
| Sale-side cap | caller price capped at twice authoritative quote | `src/farmbench/engine/markets.ts:763-814` (doc `lat.md/events-markets.md:15`) |
| Negotiated sale | agreed engine price, caller price ignored | `src/farmbench/tools/registry/advanced-systems.ts:563-687` |
| Forged signal refs | only persisted signals resolve | `src/farmbench/engine/market-advice.ts:475-498` |

## Trace

`order_input` accepts quantity, product, supplier and optional delivery/refuge
fields. It does not accept a unit price at all; `placeInputOrder` computes the
quote internally. The input-market read tool likewise reports engine values. On
the sale side `sell_spot` derives its quote from market state and caps any caller
mark; advice-led sales resolve a persisted `signalRef`, never a caller value.

## What works

- No caller-supplied input price can move cash.
- Ignored caller fields are disclosed rather than silently used.
- The advice path rejects unknown/stale refs before any sale.

## What is broken

- Nothing material found on this stage.

## Evidence class

source-verified.
