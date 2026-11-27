# Stage 9 — Specific duties: trade, lend/borrow and donation

**Stage verdict: Partially functional.** Buy/sell, equipment lend/borrow and donate all mutate and persist state; donation books no NAV credit.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools |
| Reachable | PASS | validation |
| Executed | PASS | handler |
| Effective | PASS | real transfer |
| Observable and recoverable | PASS | readouts |
| Settled and durable | PASS | ledger |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `donate` tool | `tools/registry/community.ts:1195` | source-verified |
| `share_equipment` | `tools/registry/community.ts:986` | source-verified |

## Full trace

- **Handler.** Donation transfer recorded; no cash mint. _[source-verified]_

## Consequence

All duties observable through `get_community`/`get_reputation`.
