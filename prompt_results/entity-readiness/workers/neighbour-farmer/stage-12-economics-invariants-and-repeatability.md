# Stage 12 — Economics Invariants And Repeatability

**Stage verdict: Not verifiable beyond source.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools once |
| Reachable | PASS | reachable |
| Executed | PASS | mutations real |
| Effective | PARTIAL | economics partly quoted |
| Observable/recoverable | PASS | NAV source-derived |
| Settled/durable | PARTIAL | invariants source-derived |
| Repeatable/economical | NOT VERIFIABLE | no seeded run |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityTermsMultiplier` bounded formula published in `get_reputation` and used by `trade_with_neighbour` | `src/farmbench/engine/community.ts:137; src/farmbench/tools/registry/community.ts:322,751-858` | source-verified |
| Unified farm+NPC elevator queue with idle cost consumed by a public logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| Neighbour state/inventory/receivables survive tick and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Invariants.** `assertStateInvariants` (src/farmbench/engine/state/invariants.ts). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Trade/donation/complaint costs are source-derived; relationship profitability unprobed.
