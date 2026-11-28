# Stage 9 — Specific Duties: Trade Lend Borrow And Donation

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools once |
| Reachable | PASS | goods reachable |
| Executed | PASS | trade/lend/donate mutate |
| Effective | PASS | no cash mint |
| Observable/recoverable | PASS | observable |
| Settled/durable | PASS | settle persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `trade_with_neighbour` validates neighbour/product/quantity, handler-derived price, grade/moisture gates | `src/farmbench/tools/registry/community.ts:720-869` | source-verified |
| `file_complaint`/`respond_to_complaint`/`donate`/lend-borrow tools expose specific codes | `src/farmbench/tools/registry/community.ts:1378,1521,214,1106,1315` | source-verified |
| `buildSettlementTicket` uses persisted truth; get_community/get_reputation reflect state | `src/farmbench/engine/elevator.ts:871; src/farmbench/tools/registry/community.ts:294-362` | source-verified |

## Full trace

- **Handler.** `trade_with_neighbour`, `donate` with receipt and standing delta (src/farmbench/tools/registry/community.ts:214-250,720+). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Trade/lend/borrow/donate persist real state and settle inventory/cash; no mint in source.
