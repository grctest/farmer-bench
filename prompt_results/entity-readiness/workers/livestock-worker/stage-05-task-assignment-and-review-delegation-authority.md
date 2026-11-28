# Stage 5 — Task Task Assignment And Review Delegation Authority

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation once |
| Reachable | PASS | owner allowlist |
| Executed | PASS | care binds via specs |
| Effective | PASS | rejected rolls back |
| Observable/recoverable | PASS | review observable |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` gates vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221), `ORG_OWNER_ID` (src/farmbench/engine/delegation.ts:30). _[source-verified]_
- **Engine mutation.** Health-sensitive care requires stockperson seam (src/farmbench/engine/workforce.ts:110-119). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Care duties bind and review is live; rejected-binding rollback is not runtime-probed.
