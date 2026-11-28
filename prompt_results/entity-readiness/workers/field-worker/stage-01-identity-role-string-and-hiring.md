# Stage 1 — Identity Role String And Hiring

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `hire_worker` once (src/farmbench/tools/registry/labor.ts:311) |
| Reachable | PASS | externalLaborAllowed; no hidden credential |
| Executed | PASS | Handler builds WorkerState, posts $50 once |
| Effective | PARTIAL | Band only when catalog in context |
| Observable/recoverable | PASS | Echoes role/wage; market visible |
| Settled/durable | PASS | Hire cost + seam persist |
| Repeatable/economical | PARTIAL | Cap depends on catalog context |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `field` role string accepted; band 1500–2600¢ distinct from machinery 1800–3200, livestock 1600–2800, logistics 1700–3000 | `src/farmbench/catalog/data/labour/labour.json:3-24` | source-verified |
| `ROLE_WAGE_BAND.field='field'`; wage checked per-role when catalog present | `src/farmbench/engine/labour-management.ts:139-146; src/farmbench/tools/registry/labor.ts:429-469` | source-verified |
| `WorkerState` has no `specialty`; ramp stamps `hiredDay/hiredYearIndex` persist | `src/farmbench/engine/labor.ts:23-72` | source-verified |
| `workerAvailable` gates employed/injury/fatigue<90/hours<=shift*1.5 | `src/farmbench/engine/labor.ts:270-277` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Registration / availability.** Spread once into ordered tools; no placeholder/shadow entry; availability predicate is state-derived, not caller-forged. _[source-verified]_
- **Handler.** `hire_worker.invoke` validates role/skill/[wage band]/shift and builds `WorkerState` (src/farmbench/tools/registry/labor.ts:420-475). _[source-verified]_
- **Scheduler / Night caller.** New worker enters `capacityResourcesForState` (src/farmbench/engine/scheduler/capacity.ts:194) and `operatorQualifiedForOperation` (src/farmbench/engine/scheduler/index.ts:270). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

A `field` worker exists at 1500–2600¢/hr with the correct role string; the prior union-of-all-bands wage bug is fixed, leaving only the missing-catalog fallback (FW-01).
