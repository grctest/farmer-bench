# Stage 9 — Milker Duties And Interactions With Herd Milk And Machines

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | herd/milk tools once |
| Reachable | PASS | milking gate reachable |
| Executed | PASS | milk/tank changes |
| Effective | PARTIAL | parlour capacity partly modelled |
| Observable/recoverable | PARTIAL | health gates in herd views |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `dailyMilkKg` 2 or 3 milkings/day, frequency factor 1.15 at 3; `missedMilkingFactor` 15%/miss | `src/farmbench/engine/dairy-operations.ts:62-85` | source-verified |
| Bulk-tank temp dynamics, `tankDumpShare`, `bulkTankServiceable`, SCC price adjustment | `src/farmbench/engine/dairy-operations.ts:110-339,568` | source-verified |
| `milkingOutcome` blocks sale on WITHDRAWAL/TEMPERATURE/SCC and dumps milk | `src/farmbench/engine/dairy-operations.ts:458-515` | source-verified |
| `mastitisSccUplift`, somatic cell count gate (default sccLimit 400) | `src/farmbench/engine/dairy-operations.ts:499-523,477` | source-verified |

## Full trace

- **Engine mutation.** Yield, tank temperature, SCC/withdrawal gates (src/farmbench/engine/dairy-operations.ts:62-515). _[source-verified]_
- **Observation / alert.** No consolidated parlour view (MK-02). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Milking reaches real milk/health state; consolidated parlour observation is MK-02.
