# Stage 5 — Task Assignment Review And Delegation Of Trades

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | trade tool once |
| Reachable | PASS | owner authority |
| Executed | PASS | validates all inputs |
| Effective | PASS | rollback coded |
| Observable/recoverable | PASS | rejections specific |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `trade_with_neighbour` validates neighbour/product/quantity, handler-derived price, grade/moisture gates | `src/farmbench/tools/registry/community.ts:720-869` | source-verified |
| `file_complaint`/`respond_to_complaint`/`donate`/lend-borrow tools expose specific codes | `src/farmbench/tools/registry/community.ts:1378,1521,214,1106,1315` | source-verified |

## Full trace

- **Handler.** `trade_with_neighbour.invoke` validates neighbour/product/integer quantity and computes price (src/farmbench/tools/registry/community.ts:726-869). _[source-verified]_
- **Authority.** `ORG_OWNER_ID` (src/farmbench/engine/delegation.ts:30) governs commitment. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Trades validate inputs and roll back on rejection; lend/borrow is a reviewed transfer with return state.
