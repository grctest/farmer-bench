# Stage 10 — Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guards once |
| Reachable | PASS | reachable |
| Executed | PASS | specific codes |
| Effective | PARTIAL | no cash mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `cdlGateForHaul` + `FARM_CDL_EXEMPT_MILES=150`; `HAUL_MIN_SKILL=0.5` | `src/farmbench/engine/scheduler/index.ts:181,295-300,378-391` | source-verified |
| 25-short-ton payload, 15,000 lb Feb–Apr axle, 80,000 lb GVW via `haulComplianceVerdict`/`axleLimitLb` | `src/farmbench/engine/scheduler/index.ts:396-470; src/farmbench/engine/crop-haul.ts:80-116; src/farmbench/engine/elevator.ts:29-37` | source-verified |
| Fuel reserve `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `FUEL_RESERVE_LOW` alert | `src/farmbench/engine/machinery.ts:1186-1234` | source-verified |
| Fatigue `5*max(0,h-8)`, `workerAvailable`, conditional Night −12 | `src/farmbench/engine/labor.ts:104-108,270-277; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |

## Full trace

- **Handler.** CDL, overload, axle, fuel and queue guards (`src/farmbench/engine/scheduler/index.ts:378-470`, `src/farmbench/engine/machinery.ts:1221`). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Named guards have specific codes; non-destructiveness not runtime-probed.
