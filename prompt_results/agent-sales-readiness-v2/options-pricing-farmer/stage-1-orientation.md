# Stage 1 - Orientation

Can the agent see option contracts, strikes and expiries through an exposed tool before trading?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Contract read tool is registered | `get_option_contracts` `src/farmbench/tools/registry/quotes.ts:208-272` | source-verified | Pass |
| Strikes and bounds are shown | `quotes.ts:227-257` | source-verified | Pass |
| Expiry is shown | `expiryMonth`, `expiresDay` `quotes.ts:256-257` | source-verified | Pass |
| Premium and margin bands are shown | `premiumPct`, `marginPct`, `catalogFloorCentsPerUnit`, `quotedPremiumCentsPerUnit` `quotes.ts:245-255` | source-verified | Pass |
| Open positions are shown | `quotes.ts:264-267`; observation `src/farmbench/engine/observe-views.ts:923-950` | source-verified | Pass |
| Enabling tool named | `enablingTool: 'open_option'` `quotes.ts:267` | source-verified | Pass |

## Trace

- Public tool: `get_option_contracts` (`domain: markets`, phase `*`, read-only).
- Availability: phase-only filter (`src/farmbench/tools/registry.ts:747-770`).
- Handler: reads the option catalog from context; quotes only when a crop and live market exist.
- Interaction: `open_option`/`settle_option` are registered in `advanced-systems.ts`.

## What works

An agent can discover contracts, strikes, expiries, the catalog floor and the engine quote, then see its open positions.

## What is broken

No orientation defect found. The read defaults `daysRemaining` to 30 and `strike` to the minimum when the agent omits them, which is a reasonable but implicit default worth echoing.

## How to fix

Echo the defaults used (`strikeCentsPerUnit`, `daysRemaining`) in each row so the shown quote is reproducible.
