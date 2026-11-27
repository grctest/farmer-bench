# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Standing/band and next repair actions are visible; consistent good dealing raises standing, but there is no explicit coaching tool for neighbours.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | rep reads |
| Reachable | PASS | standing |
| Executed | PASS | handler |
| Effective | PARTIAL | no coaching tool |
| Observable and recoverable | PASS | readouts |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityStandingBand` ally 85/friendly 65/neutral 35/strained 15 | `engine/community.ts:119-130` | source-verified |
| `communityTermsMultiplier` / `communityStandingMultiplier` real | `engine/community.ts:132-145` | source-verified |

## Full trace

- **Public tool + schema.** `get_community`, `get_reputation`. _[source-verified]_
- **Handler.** Standing changes through trade/donate/respond. _[source-verified]_

## Consequence

Repair is actionable; no separate coaching mechanic exists.
