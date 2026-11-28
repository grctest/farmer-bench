# Stage 5 — Task Assignment Review And Delegation

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation once |
| Reachable | PASS | owner allowlist |
| Executed | PASS | machine+operator binds |
| Effective | PASS | recheck at execution |
| Observable/recoverable | PASS | review observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `operatorQualifiedForOperation` checks specialty, 0.6 floor, fatigue/injury, daily shift cap, spend authority | `src/farmbench/engine/scheduler/index.ts:270-393` | source-verified |
| `noShowProbFor`/`reliabilityScoreFor`/`ORG_OWNER_ID` wired | `src/farmbench/engine/task-assignments.ts:409,422; src/farmbench/engine/delegation.ts:30` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221). _[source-verified]_
- **Handler.** Requalification at execution; no fuel/hours consumed on rejected bind. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Work orders bind machine plus qualified operator and recheck at execution.
