# Stage 1 — Identity Identity Role String And Hiring

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `hire_worker` once |
| Reachable | PASS | externalLaborAllowed |
| Executed | PASS | WorkerState built, $50 posted |
| Effective | PARTIAL | Band only with catalog |
| Observable/recoverable | PASS | Echoes role/wage |
| Settled/durable | PASS | Hire persists |
| Repeatable/economical | PARTIAL | Cap depends on catalog |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `livestock` role; band 1600–2800¢; `ROLE_WAGE_BAND.livestock='livestock'` | `src/farmbench/catalog/data/labour/labour.json:14-16; src/farmbench/engine/labour-management.ts:139-146; src/farmbench/tools/registry/labor.ts:429-469` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Registration / availability.** Spread once into ordered tools; no placeholder/shadow entry; availability predicate is state-derived, not caller-forged. _[source-verified]_
- **Handler.** Role/skill/wage validation (src/farmbench/tools/registry/labor.ts:420-475). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Livestock role and band are live; milker/stockperson are specialties, not role strings (LW-01).
