# Stage 6 — Payroll Analogue: Prices Terms And Settlement

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | trade tools once |
| Reachable | PASS | terms reachable |
| Executed | PASS | posted once |
| Effective | PASS | standing-derived price |
| Observable/recoverable | PASS | price observable |
| Settled/durable | PASS | settle persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityTermsMultiplier` bounded formula published in `get_reputation` and used by `trade_with_neighbour` | `src/farmbench/engine/community.ts:137; src/farmbench/tools/registry/community.ts:322,751-858` | source-verified |
| `trade_with_neighbour` validates neighbour/product/quantity, handler-derived price, grade/moisture gates | `src/farmbench/tools/registry/community.ts:720-869` | source-verified |
| `buildSettlementTicket` uses persisted truth; get_community/get_reputation reflect state | `src/farmbench/engine/elevator.ts:871; src/farmbench/tools/registry/community.ts:294-362` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** Price from `communityTermsMultiplier`/`neighbourPriceCents`; `applyCashLedger` posts (src/farmbench/tools/registry/community.ts:769-775). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Standing-adjusted terms post through the normal cash/ledger path; caller cannot override price.
