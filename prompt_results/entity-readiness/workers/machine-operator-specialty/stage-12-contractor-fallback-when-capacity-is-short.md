# Stage 12 — Contractor Fallback When Capacity Is Short

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | contractor tools once |
| Reachable | PASS | market reachable |
| Executed | PASS | cost/capacity posted |
| Effective | PARTIAL | crop gates partly rechecked |
| Observable/recoverable | PASS | capacity observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Contractor fallback via `get_contractor_market`/custom-job market with posted cost/capacity | `src/farmbench/tools/registry/machinery.ts; src/farmbench/engine/custom-job-market.ts:493` | source-verified |
| Machine hours/condition/operator state survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `get_contractor_market`, custom-job market (src/farmbench/engine/machinery.ts registry; custom-job-market.ts:493). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Contractor fallback reaches posted cost/capacity; full gate parity with owned machines is partial.
