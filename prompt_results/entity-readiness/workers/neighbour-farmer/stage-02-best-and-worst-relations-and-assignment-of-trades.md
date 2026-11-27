# Stage 2 — Best and worst relations and assignment of trades

**Stage verdict: Partially functional.** Standing bands and terms multipliers are real, but the price/term effect in `trade_with_neighbour` uses a provisional multiplier rather than a full published band table.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | trade tool |
| Reachable | PASS | standing precondition |
| Executed | PASS | handler |
| Effective | PARTIAL | partial terms |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityStandingBand` ally 85/friendly 65/neutral 35/strained 15 | `engine/community.ts:119-130` | source-verified |
| `communityTermsMultiplier` / `communityStandingMultiplier` real | `engine/community.ts:132-145` | source-verified |
| `trade_with_neighbour` handler | `tools/registry/community.ts:720` | source-verified |

## Full trace

- **Public tool + schema.** `trade_with_neighbour`. _[source-verified]_
- **Handler.** Engine derives price/terms; caller labels not authoritative. _[source-verified]_

## Consequence

Low standing faces worse terms; exact published band is not fully enumerated.
