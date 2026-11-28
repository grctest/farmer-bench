# Stage 5 — Task Assignment And Review Delegation Authority

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation once |
| Reachable | PASS | owner allowlist |
| Executed | PASS | care binds by specialty |
| Effective | PARTIAL | work-order bind unsupported |
| Observable/recoverable | PASS | review observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| `stockperson` has NO `SPECIALTY_FOR_OPERATION` entry — work orders do not require it | `src/farmbench/engine/scheduler/index.ts:234-254` | source-verified |
| Performance/coaching/autonomy tools once | `src/farmbench/tools/registry/labor-performance.ts:23,51,69,111` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221). _[source-verified]_
- **Handler.** Care specialty gate (src/farmbench/engine/workforce.ts:110-119); no work-order gate for stockperson. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Care duties bind/review; work-order specialty binding is SP-01.
