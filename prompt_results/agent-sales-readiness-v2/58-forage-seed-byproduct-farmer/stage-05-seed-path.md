# Stage 5 - Seed path

`seedOrderDepositCents`: is seed buy-only, and is there any tool that sells seed?

## Gate verdict

**Fully functional as buy-only by design; the persona's "sell seed" goal is unsupported.**

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Deposit helper | 10% of order cost, 0 for non-seed | `src/farmbench/engine/input-market.ts:311-321` | source-verified |
| Deposit caller | order quote `depositCents` | `src/farmbench/engine/input-market.ts:1010` | source-verified |
| Order-only path | seed is ordered via `order_input` | `src/farmbench/tools/registry/inputs.ts:327-344` | source-verified |
| Sale gate | seed is `NOT_SELLABLE` | `src/farmbench/engine/diversified-enterprises.ts:304-317` | source-verified |
| Gate outlets | `sell_direct`, specialty sale | `src/farmbench/tools/registry/market-channels.ts:422`; `src/farmbench/tools/registry/markets-specialty.ts:912` | source-verified |
| Dedicated seed sale tool | none found | - | source-verified by exhaustive rg of sale registries |

## What works

- Seed is priced as an input with a non-refundable deposit; cancellation forfeits it.

## What is broken

- There is no seed revenue path at all, so a persona asked to "sell seed" has nothing to call. The
  gate exists only at two outlets (see F58-03).

## Fix

Either publish an explicit "seed is not marketable" fact in observation or add a legitimate
saved-seed sale outlet with quality and certification gates.
