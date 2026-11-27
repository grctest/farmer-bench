# Stage 5 — Task assignment, review and delegation of trades

**Stage verdict: Partially functional.** `trade_with_neighbour` validates ID/goods/standing before mutation and rolls back; lend/borrow is a priced loan with return obligation.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | trade/lend tools |
| Reachable | PASS | owner authority |
| Executed | PASS | validation |
| Effective | PASS | reviewed transfer |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | rollback |
| Repeatable and economical | PASS | return |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `share_equipment`/`return_equipment` | `tools/registry/community.ts:986,1116` | source-verified |
| `ORG_OWNER_ID` | `engine/delegation.ts:30` | source-verified |

## Full trace

- **Handler.** Caller `feeCents` ignored; engine derives fee. _[source-verified]_

## Consequence

Rejected trade moves no inventory/cash; lend is not a free inventory mint.
