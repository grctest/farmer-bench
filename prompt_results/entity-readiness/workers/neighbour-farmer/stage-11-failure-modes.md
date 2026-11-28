# Stage 11 — Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guards once |
| Reachable | PASS | reachable |
| Executed | PASS | specific codes |
| Effective | PARTIAL | no mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `adjustNeighbourStanding` bounded/persisted, `recordNeighbourComplaint`, `driftComplaintRisk` | `src/farmbench/engine/community.ts:461,516,571` | source-verified |
| Unified farm+NPC elevator queue with idle cost consumed by a public logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| `file_complaint`/`respond_to_complaint`/`donate`/lend-borrow tools expose specific codes | `src/farmbench/tools/registry/community.ts:1378,1521,214,1106,1315` | source-verified |

## Full trace

- **Handler.** Drift complaint, standing collapse, hostile refusal, unreturned machine, lost slot guard paths. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Guard paths coded with specific codes; non-destructiveness unprobed.
