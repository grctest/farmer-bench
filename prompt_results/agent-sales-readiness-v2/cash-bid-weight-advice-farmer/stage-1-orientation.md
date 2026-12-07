# Stage 1 — Orientation

Gate: **Fully functional**.

Does an observation tool expose current cash bids and weight-class advice to
the agent before any sale?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=bid` / `action=weight` (`market-rhythm.ts:81-276`) |
| Registration | `marketRhythmToolEntries` (`market-rhythm.ts:46-283`) |
| Handler | `bid` → `cashBidCents` (`market-rhythm.ts:117`, `158-163`); `weight` → `weightClassAdvice` (`market-rhythm.ts:257`) |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state | reads `state.market.pricesCents`, inventory, herd |
| Observation/alert | bid cents + unit + basis; weight class + advice |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` |
| Evidence | source-verified |

## Trace

The agent can query a per-crop bid, a per-lot bid (with `lotId`), or a weight
assessment for a species or persisted herd before selling. Orientation passes;
the data is real, just advisory.
