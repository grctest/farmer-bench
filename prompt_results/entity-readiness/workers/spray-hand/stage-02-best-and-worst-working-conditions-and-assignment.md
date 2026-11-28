# Stage 2 — Best And Worst Working Conditions And Assignment

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | spray tool once |
| Reachable | PASS | readouts reachable |
| Executed | PASS | assignment reads state |
| Effective | PARTIAL | weather/neighbour partly advisory |
| Observable/recoverable | PARTIAL | conditions observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION.spray='spray_hand'` with cert-based equivalence | `src/farmbench/engine/scheduler/index.ts:237,332-341,372-377` | source-verified |
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate binding/execution | `src/farmbench/engine/scheduler/index.ts:338-340,372-377` | source-verified |
| Label/PHI/REI/plant-back/buffer via spray-ticket terms and application-constraints | `src/farmbench/engine/spray-ticket-terms.ts; src/farmbench/engine/application-constraints.ts` | source-verified |
| API manifest publishes `soilTestResultAvailable` and tool schemas | `src/farmbench/api-manifest.json` | source-verified |

## Full trace

- **Engine mutation.** `operatorQualifiedForOperation` checks certs/condition (src/farmbench/engine/scheduler/index.ts:270-393). _[source-verified]_
- **Observation / alert.** Some sensitivity reads are advisory (SH-03). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Assignment reads worker/crop/state; some bad conditions are penalised rather than hard-blocked (SH-03).
