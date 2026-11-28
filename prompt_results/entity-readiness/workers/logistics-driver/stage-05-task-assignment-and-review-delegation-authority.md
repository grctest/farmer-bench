# Stage 5 — Task Assignment And Review Delegation Authority

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation once |
| Reachable | PASS | owner allowlist |
| Executed | PASS | haul binds |
| Effective | PASS | rollback coded |
| Observable/recoverable | PASS | review observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Haul work binds via `delegateWorkOrder`/`verifyTask` with rollback | `src/farmbench/engine/delegation.ts:221,590; src/farmbench/engine/scheduler/index.ts:270-393` | source-verified |
| Observation exposes CDL/exempt miles/queue/load gate | `src/farmbench/tools/registry/logistics.ts; src/farmbench/engine/observe-views.ts:2597,2643` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221). _[source-verified]_
- **Engine mutation.** Haul binding rechecks `operatorQualifiedForOperation` (src/farmbench/engine/scheduler/index.ts:270) and compliance verdict. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Hired haul stays in the worker channel, not the CONTRACTOR channel; rollback unprobed.
