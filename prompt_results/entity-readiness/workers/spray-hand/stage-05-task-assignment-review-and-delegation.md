# Stage 5 — Task Assignment Review And Delegation

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation once |
| Reachable | PASS | owner allowlist |
| Executed | PASS | spray binds via specs |
| Effective | PASS | recheck at execution |
| Observable/recoverable | PASS | review observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION.spray='spray_hand'` with cert-based equivalence | `src/farmbench/engine/scheduler/index.ts:237,332-341,372-377` | source-verified |
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate binding/execution | `src/farmbench/engine/scheduler/index.ts:338-340,372-377` | source-verified |
| `task-assignments` noShow/reliability, `ORG_OWNER_ID` delegation authority | `src/farmbench/engine/task-assignments.ts:409,422; src/farmbench/engine/delegation.ts:30` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221), `ORG_OWNER_ID` (src/farmbench/engine/delegation.ts:30). _[source-verified]_
- **Handler.** Cert recheck at execution (src/farmbench/engine/scheduler/index.ts:372-377); `noShowProbFor`/`reliabilityScoreFor` (src/farmbench/engine/task-assignments.ts:409,422). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Spray binds through the qualified hand and rechecks certs; rollback unprobed.
