# Stage 7 — Safety Complaints And Health Of The Relationship

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | complaint tools once |
| Reachable | PASS | drift reachable |
| Executed | PASS | complaint persists |
| Effective | PASS | escalation live |
| Observable/recoverable | PASS | standing consequence visible |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `adjustNeighbourStanding` bounded/persisted, `recordNeighbourComplaint`, `driftComplaintRisk` | `src/farmbench/engine/community.ts:461,516,571` | source-verified |
| `file_complaint`/`respond_to_complaint`/`donate`/lend-borrow tools expose specific codes | `src/farmbench/tools/registry/community.ts:1378,1521,214,1106,1315` | source-verified |

## Full trace

- **Engine mutation.** `driftComplaintRisk`/`recordNeighbourComplaint`/`adjustNeighbourStanding` (src/farmbench/engine/community.ts:461,516,571). _[source-verified]_
- **Recovery.** `respond_to_complaint` restores bounded standing (src/farmbench/tools/registry/community.ts:1521+). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Complaints are persisted with economic consequences and a repair path via public tools.
