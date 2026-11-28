# Stage 5 — Task Assignment And Review Delegation Authority

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation tool once (src/farmbench/tools/registry/delegation.ts) |
| Reachable | PASS | owner allowlist reachable |
| Executed | PASS | bind via TASK_KIND_SPECS |
| Effective | PASS | rejected bind rolls back |
| Observable/recoverable | PASS | review/backlog observable |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | no full-season probe |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `FIELD_WORK_MIN_SKILL=0.5` shared by scheduler and chore gating | `src/farmbench/engine/labour-ramp.ts:13; src/farmbench/engine/scheduler/index.ts:231,328` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `delegateWorkOrder` (src/farmbench/engine/delegation.ts:590), `verifyTask` (src/farmbench/engine/delegation.ts:221), `ORG_OWNER_ID` (src/farmbench/engine/delegation.ts:30). _[source-verified]_
- **Engine mutation.** Field work binds above `FIELD_WORK_MIN_SKILL`; rejected bind consumes no hours. _[source-verified]_
- **Observation / alert.** `readiness.reviewBacklog` in `src/farmbench/engine/observe.ts:2706-2713`. _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Field work orders bind and review is live; guard paths must be runtime-probed for rollback (FW-07).
