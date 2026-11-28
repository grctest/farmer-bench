# Stage 4 — Scheduling Capacity Queue Wait And Fuel

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | capacity tool once |
| Reachable | PASS | driver hours reachable |
| Executed | PASS | hours/fatigue accrue |
| Effective | PARTIAL | queue/fuel partly pre-commit |
| Observable/recoverable | PASS | fuel/queue observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Unified farm+NPC elevator queue and idle cost consumed by logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| Fuel reserve `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `FUEL_RESERVE_LOW` alert | `src/farmbench/engine/machinery.ts:1186-1234` | source-verified |
| Fatigue `5*max(0,h-8)`, `workerAvailable`, conditional Night −12 | `src/farmbench/engine/labor.ts:104-108,270-277; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |

## Full trace

- **Engine mutation.** `unifiedReceivingQueue` prices farm+NPC queue (src/farmbench/tools/registry/logistics.ts:548-574); `fuelBurnAgainstReserve` (src/farmbench/engine/machinery.ts:1221). _[source-verified]_
- **Scheduler / Night caller.** Daily shift cap `workerWithinDailyShiftCap` (src/farmbench/engine/scheduler/index.ts:318-322); Night recovery conditional (src/farmbench/engine/labor-system.ts:1015+). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Queue wait consumes real time/cost and a 5 L reserve can strand a load; recovery is conditional (LG-03).
