# Stage 2 — Best And Worst Working Conditions And Assignment

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | machine tools once |
| Reachable | PASS | condition reachable |
| Executed | PASS | binding checks specialty/skill |
| Effective | PARTIAL | cold/lay-up at execution |
| Observable/recoverable | PARTIAL | condition observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| All till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick/bale/forage/irrigate/construct map to machine_operator | `src/farmbench/engine/scheduler/index.ts:238-253` | source-verified |
| `operatorQualifiedForOperation` checks specialty, 0.6 floor, fatigue/injury, daily shift cap, spend authority | `src/farmbench/engine/scheduler/index.ts:270-393` | source-verified |
| 100 h service interval; engine hours accrue; condition bands 0-100, ground below 40 | `src/farmbench/engine/machinery.ts:208,273-287` | source-verified |
| Cold-start risk, lay-up, trafficability and 5 L reserve live | `src/farmbench/engine/machinery.ts:1186-1346; src/farmbench/engine/scheduler/index.ts` | source-verified |

## Full trace

- **Handler.** `operatorQualifiedForOperation` (src/farmbench/engine/scheduler/index.ts:270-393); condition/ground gates (src/farmbench/engine/machinery.ts:273-287). _[source-verified]_
- **Observation / alert.** Cold/lay-up effects are execution-time (MO-04). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Assignment reads specialty, skill and condition; bad machine state mostly bites at execution (MO-04).
