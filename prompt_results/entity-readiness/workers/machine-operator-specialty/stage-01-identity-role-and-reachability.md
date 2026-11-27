# Stage 1 — Identity, role and reachability

**Stage verdict: Fully functional.** `machine_operator` is a distinct specialty at minSkill 0.6, assignable via `manage_workforce`, gated by exact specialty match at binding.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce exposed |
| Reachable | PASS | skill gate |
| Executed | PASS | handler |
| Effective | PASS | exact match |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | catalog recheck |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.machine_operator` minSkill 0.6, 'Field and harvest machinery' | `engine/workforce.ts:32` | source-verified |
| `SPECIALTY_FOR_OPERATION` maps till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick/bale/forage/irrigate/construct→machine_operator | `engine/scheduler/index.ts:234-263` | source-verified |
| `operatorQualifiedForOperation` requires specialty + min skill 0.6 | `engine/scheduler/index.ts:328-355` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` hire/specialty. _[source-verified]_
- **Handler.** `setWorkerSpecialty` checks skill ≥ 0.6. _[source-verified]_
- **Observation.** status reports skill/specialty. _[source-verified]_

## Consequence

Reachable without caller-forged qualification; no alias collapse.
