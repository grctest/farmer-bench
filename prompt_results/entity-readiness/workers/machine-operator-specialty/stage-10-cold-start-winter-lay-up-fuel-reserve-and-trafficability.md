# Stage 10 — Cold Start Winter Lay Up Fuel Reserve And Trafficability

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | lay_up/refuel tools once |
| Reachable | PASS | states reachable |
| Executed | PASS | effects applied at execution |
| Effective | PARTIAL | not all pre-bind codes |
| Observable/recoverable | PASS | alerts observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Cold-start risk, lay-up, trafficability and 5 L reserve live | `src/farmbench/engine/machinery.ts:1186-1346; src/farmbench/engine/scheduler/index.ts` | source-verified |

## Full trace

- **Engine mutation.** `coldStartFailureRisk` (src/farmbench/engine/machinery.ts:1307); `fuelBurnAgainstReserve` (src/farmbench/engine/machinery.ts:1221); 5 L reserve alert (src/farmbench/engine/machinery.ts:1186). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Cold/lay-up/fuel/trafficability change execution and cost; pre-bind readouts are MO-04.
