# Stage 11 — Observation Status And The Next Enabling Tool

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools once |
| Reachable | PASS | reachable |
| Executed | PASS | buildObservation runs |
| Effective | PARTIAL | some readouts indirect |
| Observable/recoverable | PASS | queue/fuel visible |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Unified farm+NPC elevator queue and idle cost consumed by logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| Fuel reserve `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `FUEL_RESERVE_LOW` alert | `src/farmbench/engine/machinery.ts:1186-1234` | source-verified |
| Observation exposes CDL/exempt miles/queue/load gate | `src/farmbench/tools/registry/logistics.ts; src/farmbench/engine/observe-views.ts:2597,2643` | source-verified |

## Full trace

- **Observation / alert.** CDL/exempt miles and payload verdict in `src/farmbench/engine/observe-views.ts:2597,2643`; `FUEL_RESERVE_LOW` alert (src/farmbench/engine/machinery.ts:1186). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Most driver gates are observable; some readouts are indirect rather than pre-commit numbers.
