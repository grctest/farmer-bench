# Stage 6 — Price and terms

Do complaints change prices, contracts or access, beyond a standing number?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | terms multiplier in community read |
| Reachable | Yes | neighbour-gated exchange tools |
| Executed | Yes | applied by tool handlers |
| Effective | Yes | ±5% terms, ±5% price |
| Observable | Yes | multiplier label in observation |
| Settled | Yes | on neighbour trade/lease paths |
| Repeatable | Yes | derived from persisted standing |

## Trace

- `communityTermsMultiplier` is read by `trade_with_neighbour` / lease and donation paths (`src/farmbench/tools/registry/community.ts:178`, `:439`).
- `communityStandingMultiplier` prices spray standing in work-order planning (`src/farmbench/tools/work-order-planning.ts:546`).
- Direct channels apply their own standing deltas (`src/farmbench/engine/direct-channels.ts` via `clampStanding`).
- Observation: `communityTermsMultiplier` exposed (`src/farmbench/engine/observe.ts:3414`).
- Source symbols: `src/farmbench/engine/community.ts:142`, `:150`; `src/farmbench/tools/registry/community.ts:178`.
- Evidence class: source-verified.

## Notes

Terms and prices do respond, but only on channels where the affected neighbour is the counterparty. Elevator, coop and general spot prices do not read neighbour standing (Low, FB54-L2).
