# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the information advantage landing in cash,
receivables, NAV or buyer standing, or is the advice layer cosmetic?

**Verdict: Partially functional / Not verifiable for the 365-day outcome.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Advice fee | paid read charges cash and owner hours | `src/farmbench/tools/registry/info-advice.ts:242-272` |
| Sale price effect | ±1% on the executed spot quote | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:677-684` |
| Standing effect | explicitly `'none'` | `src/farmbench/engine/market-advice.ts:414`, `info-advice.ts:338` |
| Basis/HTA | contract price changes | `markets.ts:516`, `marketing-contracts.ts:756` |
| Rumours | no settlement effect | `src/farmbench/engine/info-network.ts:246` |
| Value tool | descriptive | `src/farmbench/tools/registry/info-value.ts:80-85` |
| Sale cash | posted by `sellSpot`/`sellSpotLot` at effective price | `markets-tool-sell-spot.ts:719-744` |

## Trace

Buying a read debits cash and owner hours. A delivered, fresh price signal changes
the spot sale's effective price by at most 1%, which flows into the crop-sales
ledger entry and cash. Basis/HTA signals change contract pricing. Buyer standing
is untouched by advice by design; rumours never settle.

## What works

- The advice advantage is real and lands in cash through the executed sale.
- The cost of information is charged, so the loop is economically closed.
- Standing neutrality is enforced.

## What cannot be verified

- Whether the 1% edge exceeds the read cost at seed 42 over 365 days needs the
  harness (not authorized). With reads costing up to 50,000 cents, the edge may
  be net-negative for most sales.
- The rumour leg has no settlement to observe.

## Fix

Publish an expected-value row (`capBps * engine price - read cost`) so the agent
can see when a read is worth buying.

## Evidence class

source-verified for mechanics; 365-day outcome not re-probed.
