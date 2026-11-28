# Stage 11 — Observation Status And The Next Enabling Tool

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools once |
| Reachable | PASS | reachable |
| Executed | PASS | buildObservation runs |
| Effective | PARTIAL | parlour view missing |
| Observable/recoverable | PASS | crew ramp surfaced |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Bulk-tank temp dynamics, `tankDumpShare`, `bulkTankServiceable`, SCC price adjustment | `src/farmbench/engine/dairy-operations.ts:110-339,568` | source-verified |
| `milkingOutcome` blocks sale on WITHDRAWAL/TEMPERATURE/SCC and dumps milk | `src/farmbench/engine/dairy-operations.ts:458-515` | source-verified |

## Full trace

- **Observation / alert.** Crew ramp via `src/farmbench/engine/observe-alerts.ts:2201`; dairy/herd views; no single parlour readout (MK-02). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Crew ramp is observable; parlour-specific cadence/tank/SCC/withdrawal consolidated view is MK-02.
