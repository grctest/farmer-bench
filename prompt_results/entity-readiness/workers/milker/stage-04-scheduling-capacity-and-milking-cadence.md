# Stage 4 — Scheduling Capacity And Milking Cadence

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools once |
| Reachable | PASS | cadence reachable |
| Executed | PASS | 2-3/day schedulable |
| Effective | PARTIAL | missed milking not consolidated |
| Observable/recoverable | PARTIAL | cadence in dairy state |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `dailyMilkKg` 2 or 3 milkings/day, frequency factor 1.15 at 3; `missedMilkingFactor` 15%/miss | `src/farmbench/engine/dairy-operations.ts:62-85` | source-verified |
| Bulk-tank temp dynamics, `tankDumpShare`, `bulkTankServiceable`, SCC price adjustment | `src/farmbench/engine/dairy-operations.ts:110-339,568` | source-verified |

## Full trace

- **Engine mutation.** `dailyMilkKg` 2/3 and `missedMilkingFactor` (src/farmbench/engine/dairy-operations.ts:62-85). _[source-verified]_
- **Observation / alert.** Herd/milk views; no consolidated parlour-crew missed-milking alert (src/farmbench/engine/observe.ts). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Cadence is real and larger herds scale hours; missed-milking visibility is MK-02.
