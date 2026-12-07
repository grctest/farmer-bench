# Stage 6 - Tool route

Do `open_option` and `settle_option` dispatcher actions mutate real state and post cash?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| `open_option` is registered once | `src/farmbench/tools/registry/advanced-systems.ts:699-878` | source-verified | Pass |
| It appends a position | `advanced-systems.ts:858-862` | source-verified | Pass |
| It posts premium | `advanced-systems.ts:793-830` | source-verified | Pass |
| It posts short margin | `advanced-systems.ts:831-849` | source-verified | Pass |
| It gates cash | `advanced-systems.ts:783-791` | source-verified | Pass |
| `settle_option` is registered once | `advanced-systems.ts:880-1037` | source-verified | Pass |
| It settles and posts cash | `advanced-systems.ts:940-1006` | source-verified | Pass |
| It updates the position status | `advanced-systems.ts:1015-1022` | source-verified | Pass |
| It refuses a repeat | `advanced-systems.ts:902-908` | source-verified | Pass |
| It blocks early short settlement | `advanced-systems.ts:909-923` | source-verified | Pass |
| Aliases are admitted | `src/farmbench/tools/registry.ts:357-362` (`positionId` -> `position`) | source-verified | Pass |

## Trace

- Public tools: `open_option` (`domain: options`, phase `*`), `settle_option` (phase `*`).
- Availability: phase-only; no domain prerequisite (`src/farmbench/tools/registry.ts:747-770`).
- Mutation: `options.positions`, `ledger`, `finance.cashCents`.
- Observation: `get_option_contracts` shows open positions; the sales slice shows marks.

## What works

Both routes are exposed, reachable by phase, state-mutating and ledger-posting. Repeats and illegal early short settlement return specific codes.

## What is broken

No route defect found. The missing risk controls are engine-side (stage 5), not routing.

## How to fix

Nothing at the route layer.
