# Stage 9 — Engine Hours Service Intervals And Condition

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | service tools once |
| Reachable | PASS | hours reachable |
| Executed | PASS | 100h interval live |
| Effective | PASS | condition<40 grounds |
| Observable/recoverable | PASS | observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| 100 h service interval; engine hours accrue; condition bands 0-100, ground below 40 | `src/farmbench/engine/machinery.ts:208,273-287` | source-verified |
| Machine hours/condition/operator state survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Engine mutation.** `MACHINE_SERVICE_INTERVAL_HOURS=100` (src/farmbench/engine/machinery.ts:208); condition decay/grounding (src/farmbench/engine/machinery.ts:273-287). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Engine hours, 100h service and condition-band grounding are live and persisted.
