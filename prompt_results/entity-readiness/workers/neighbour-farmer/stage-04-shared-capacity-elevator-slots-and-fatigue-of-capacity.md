# Stage 4 — Shared Capacity Elevator Slots And Fatigue Of Capacity

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | logistics tools once |
| Reachable | PASS | queue reachable |
| Executed | PASS | contested queue priced |
| Effective | PASS | booking-order access |
| Observable/recoverable | PASS | capacity observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `npc-hansen`: 640 ac, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative | `src/farmbench/catalog/data/competitors/competitors.json:4-15` | source-verified |
| Unified farm+NPC elevator queue with idle cost consumed by a public logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| `buildSettlementTicket` uses persisted truth; get_community/get_reputation reflect state | `src/farmbench/engine/elevator.ts:871; src/farmbench/tools/registry/community.ts:294-362` | source-verified |

## Full trace

- **Engine mutation.** `unifiedReceivingQueue` combines farm+NPC bookings (src/farmbench/tools/registry/logistics.ts:548-574). _[source-verified]_
- **Settlement.** `buildSettlementTicket` (src/farmbench/engine/elevator.ts:871). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Slot contention is now consumed by a public tool (NF-01 resolved); standing is not a slot priority.
