# Stage 7 - Caller-price rejection

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Ignored price aliases | `IGNORED_SALE_PRICE_ARGS` | `src/farmbench/engine/markets.ts:156` | source-verified |
| Direct sale echoes ignored keys | union with finished-good args and grade | `src/farmbench/tools/registry/market-channels.ts:857` | source-verified |
| Florist demand echoes price keys | `priceCents`, `price` filtered | `src/farmbench/tools/registry/diversification.ts:620` | source-verified |
| Settlement uses engine quote | `marketPriceForLot` / `settledLotPriceCents` | `src/farmbench/engine/flower-enterprise.ts:331`, `:352` | source-verified |
| Tool schema declares the aliases | `...IGNORED_SALE_PRICE_ARGS` | `src/farmbench/tools/input-schema-fallbacks.ts:333` | source-verified |

## Trace

A caller-supplied close or price is never an input to settlement. On the direct-sale and florist-demand paths, price-like keys are collected and returned in `ignoredArgs` while the price stays the engine close.

## What works

The forged-close probe is satisfied by source inspection.

## What is broken

Nothing.

## Fix

None.
