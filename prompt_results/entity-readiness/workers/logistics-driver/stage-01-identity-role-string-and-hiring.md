# Stage 1 — Identity Role String And Hiring

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | hire_worker once |
| Reachable | PASS | externalLaborAllowed |
| Executed | PASS | WorkerState built |
| Effective | PARTIAL | Band only with catalog |
| Observable/recoverable | PASS | Echoes role/wage |
| Settled/durable | PASS | Hire persists |
| Repeatable/economical | PARTIAL | Cap depends on catalog |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `logistics` role; band 1700–3000¢; distinct from contractor hauling | `src/farmbench/catalog/data/labour/labour.json:17-19; src/farmbench/engine/labour-management.ts:139-146` | source-verified |
| Observation exposes CDL/exempt miles/queue/load gate | `src/farmbench/tools/registry/logistics.ts; src/farmbench/engine/observe-views.ts:2597,2643` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Registration / availability.** Spread once into ordered tools; no placeholder/shadow entry; availability predicate is state-derived, not caller-forged. _[source-verified]_
- **Handler.** `hire_worker.invoke` — no caller-declared `cdlExemptMiles`; gate reads catalog constant (src/farmbench/tools/registry/labor.ts:549). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Hired `logistics` driver is a worker, not a CONTRACTOR entry; wage fallback remains (LG-01).
