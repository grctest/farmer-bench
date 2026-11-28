# Stage 1 — Identity Role And Reachability

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce once |
| Reachable | PASS | 0.6 floor reachable |
| Executed | PASS | WorkerState/seam built |
| Effective | PASS | all ops mapped |
| Observable/recoverable | PASS | specialty observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.machine_operator` minSkill 0.6, 'Field and harvest machinery' | `src/farmbench/engine/workforce.ts:32` | source-verified |
| All till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick/bale/forage/irrigate/construct map to machine_operator | `src/farmbench/engine/scheduler/index.ts:238-253` | source-verified |
| `operatorQualifiedForOperation` checks specialty, 0.6 floor, fatigue/injury, daily shift cap, spend authority | `src/farmbench/engine/scheduler/index.ts:270-393` | source-verified |
| Machine hours/condition/operator state survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** Specialty floor 0.6 (src/farmbench/engine/workforce.ts:32); mapping (src/farmbench/engine/scheduler/index.ts:238-253). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

`machine_operator` is distinct, provider-visible and maps every listed operation.
