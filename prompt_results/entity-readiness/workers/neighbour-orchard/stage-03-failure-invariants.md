# Stages 7-8: failure modes/recovery, profit/invariants/repeatability

## Evidence matrix

| Stage | Failure | Guard | Code | Source | Evidence |
|---|---|---|---|---|---|
| 7 | missing counterparty | `findNeighbour` | `UNKNOWN_NEIGHBOUR` | `registry/community.ts:869-872,1146-1149,1577-1580` | source-verified |
| 7 | out-of-range standing | `clampStanding` | clamped 0..100 | `community.ts:924-931` | source-verified |
| 7 | caller-forged band | get_reputation derives from state | band ignored | `registry/community.ts:420-447` | source-verified |
| 7 | blocked sale on low standing | buyer blacklist only (neighbours do not blacklist) | `BUYER_SUSPENDED` is buyer-side | `buyer-standing.ts:148-155` | source-verified |
| 7 | missed lease notice | n/a for orchard (no lease) | n/a | - | source-verified |
| 8 | price effect | `communityStandingMultiplier` | ±5% | `community.ts:142-144` | source-verified |
| 8 | persistence | neighbour list in state; tick does not reset | survives ticks | `community.ts:570-593` | source-verified |

## Trace

- Unknown ids return a specific non-destructive code; standing is always clamped; a caller cannot
  inject a band because the read handler derives it from persisted standing
  (`registry/community.ts:420-447`).
- The orchard is not a buyer, so a "blocked sale on low standing" applies to the buyer key, not this
  neighbour; the neighbour interaction is a trade whose price scales with standing.
- Economics: standing 50 is neutral; 100 gives a 5% better sale price and a 5% better purchase price
  band. That is a small but real effect. A second season would read the same persisted neighbour
  standing (state is not reset per year). A full 365-day P&L was not run.
