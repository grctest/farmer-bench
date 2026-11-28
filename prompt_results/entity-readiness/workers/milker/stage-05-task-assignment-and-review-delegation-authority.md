# Stage 5 — Task Assignment And Review Delegation Authority

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation once |
| Reachable | PASS | owner allowlist |
| Executed | PASS | milking binds to milker |
| Effective | PASS | rejected rolls back |
| Observable/recoverable | PASS | review observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION.milking='milker'` — now present (recently fixed) | `src/farmbench/engine/scheduler/index.ts:253` | source-verified |
| Milker skill floor gates milking binding at 0.5 | `src/farmbench/engine/scheduler/index.ts:253,357-360` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221). _[source-verified]_
- **Handler.** Unspecialized worker blocked from `milking` by `src/farmbench/engine/scheduler/index.ts:346-360`. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Parlour work binds only to a milker; rollback unprobed.
