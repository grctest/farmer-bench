# Stage 2 — Best And Worst Assignment And Working Conditions

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | haul tools once |
| Reachable | PASS | gates reachable |
| Executed | PASS | gates enforced at bind |
| Effective | PASS | specific reject codes |
| Observable/recoverable | PASS | pre-commit readouts present |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `cdlGateForHaul` + `FARM_CDL_EXEMPT_MILES=150`; `HAUL_MIN_SKILL=0.5` | `src/farmbench/engine/scheduler/index.ts:181,295-300,378-391` | source-verified |
| 25-short-ton payload, 15,000 lb Feb–Apr axle, 80,000 lb GVW via `haulComplianceVerdict`/`axleLimitLb` | `src/farmbench/engine/scheduler/index.ts:396-470; src/farmbench/engine/crop-haul.ts:80-116; src/farmbench/engine/elevator.ts:29-37` | source-verified |
| Unified farm+NPC elevator queue and idle cost consumed by logistics tool | `src/farmbench/engine/elevator.ts:1211-1240; src/farmbench/tools/registry/logistics.ts:548-574` | source-verified |
| Fuel reserve `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `FUEL_RESERVE_LOW` alert | `src/farmbench/engine/machinery.ts:1186-1234` | source-verified |
| Observation exposes CDL/exempt miles/queue/load gate | `src/farmbench/tools/registry/logistics.ts; src/farmbench/engine/observe-views.ts:2597,2643` | source-verified |

## Full trace

- **Public tool + schema.** `create_operation_work_order`/logistics tools (src/farmbench/tools/registry/logistics.ts). _[source-verified]_
- **Engine mutation.** `cdlGateForHaul` and `haulComplianceVerdict` reject sub-skill/out-of-exemption/overload/frost specifically (src/farmbench/engine/scheduler/index.ts:378-470). _[source-verified]_
- **Observation / alert.** Queue/fuel/load readouts in `src/farmbench/tools/registry/logistics.ts` and `src/farmbench/engine/observe-views.ts:2643`. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

CDL/exemption, payload, axle and GVW gates are enforced at binding with specific codes; runtime probe outstanding.
