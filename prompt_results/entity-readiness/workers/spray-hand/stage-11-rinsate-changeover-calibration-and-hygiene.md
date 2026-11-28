# Stage 11 — Rinsate Changeover Calibration And Hygiene

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | hygiene tools once |
| Reachable | PASS | machine state reachable |
| Executed | PASS | calibration consumes state |
| Effective | PASS | changeover residue persists |
| Observable/recoverable | PASS | observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Sprayer hygiene/calibration state on machine and work order | `src/farmbench/engine/sprayer-hygiene.ts` | source-verified |

## Full trace

- **Engine mutation.** `sprayer-hygiene.ts` persists calibration/cleanout state on machine and work order. _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Calibration and changeover affect applied rate and persist on the machine/work order.
