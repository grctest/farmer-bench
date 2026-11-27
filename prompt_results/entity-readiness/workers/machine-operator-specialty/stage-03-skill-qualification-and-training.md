# Stage 3 — Skill, qualification and training

**Stage verdict: Fully functional.** All mapped operations require the exact `machine_operator` specialty and ≥0.6 skill; coaching/training raise skill; no false spray/WPS gate is imposed.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | qual tools |
| Reachable | PASS | skill gate |
| Executed | PASS | recheck |
| Effective | PASS | skill factor |
| Observable and recoverable | PASS | read |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | night pass |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION` maps till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick/bale/forage/irrigate/construct→machine_operator | `engine/scheduler/index.ts:234-263` | source-verified |
| `operatorQualifiedForOperation` requires specialty + min skill 0.6 | `engine/scheduler/index.ts:328-355` | source-verified |
| `coachWorker`/`trainWorker` | `engine/worker-performance.ts:132; labour-management.ts:514` | source-verified |
| No spray cert gate for machine ops | `engine/scheduler/index.ts:372` | source-verified |

## Full trace

- **Handler.** `operatorQualifiedForOperation` checks specialty+skill. _[source-verified]_

## Consequence

No false certification gate; qualification is authoritative.
