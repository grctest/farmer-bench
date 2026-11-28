# Stage 9 — Driver Duties And Interactions With Bins Elevators And Buyers

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | logistics tools once |
| Reachable | PASS | gates reachable |
| Executed | PASS | grain moves to buyer |
| Effective | PARTIAL | freight/shrink settled |
| Observable/recoverable | PASS | queue delays receivable |
| Settled/durable | PASS | fuel debit persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| 25-short-ton payload, 15,000 lb Feb–Apr axle, 80,000 lb GVW via `haulComplianceVerdict`/`axleLimitLb` | `src/farmbench/engine/scheduler/index.ts:396-470; src/farmbench/engine/crop-haul.ts:80-116; src/farmbench/engine/elevator.ts:29-37` | source-verified |
| Unified farm+NPC elevator queue and idle cost consumed by logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| Fuel reserve `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `FUEL_RESERVE_LOW` alert | `src/farmbench/engine/machinery.ts:1186-1234` | source-verified |
| Driver state, freight/ledger survive tick and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `schedule_delivery`/sale tools (src/farmbench/tools/registry/logistics.ts). _[source-verified]_
- **Engine mutation.** Inventory → buyer via sale path; `buildSettlementTicket` (src/farmbench/engine/elevator.ts:871); queue cost via `src/farmbench/tools/registry/logistics.ts:562`. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Haul moves real inventory and freight/shrink settle; event-driven durability unprobed.
