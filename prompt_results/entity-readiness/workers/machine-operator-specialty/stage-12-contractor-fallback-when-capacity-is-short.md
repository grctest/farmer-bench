# Stage 12 — Contractor fallback when capacity is short

**Stage verdict: Partially functional.** `settleDueContractorBookings` provides a costed fallback with capacity limits, but some capacity/cost detail is provisional.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | contractor tools |
| Reachable | PASS | capacity |
| Executed | PASS | binding |
| Effective | PARTIAL | costed fallback |
| Observable and recoverable | PARTIAL | observations partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `settleDueContractorBookings` | `engine/coop-system.ts` | source-verified |
| `contractor-capacity.ts` | `engine/contractor-capacity.ts` | source-verified |

## Full trace

- **Handler.** Contractor cost posted via ledger. _[source-verified]_

## Consequence

Fallback exists; economics provisional.
