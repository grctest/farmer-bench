# Stage 3 — Skill Qualification And Training

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | training tools once |
| Reachable | PASS | 0.6 floor enforced |
| Executed | PASS | coach raises skill |
| Effective | PASS | no spray/WPS false gate |
| Observable/recoverable | PASS | skill observable |
| Settled/durable | PASS | gain persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.machine_operator` minSkill 0.6, 'Field and harvest machinery' | `src/farmbench/engine/workforce.ts:32` | source-verified |
| All till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick/bale/forage/irrigate/construct map to machine_operator | `src/farmbench/engine/scheduler/index.ts:238-253` | source-verified |
| `operatorQualifiedForOperation` checks specialty, 0.6 floor, fatigue/injury, daily shift cap, spend authority | `src/farmbench/engine/scheduler/index.ts:270-393` | source-verified |
| `noShowProbFor`/`reliabilityScoreFor`/`ORG_OWNER_ID` wired | `src/farmbench/engine/task-assignments.ts:409,422; src/farmbench/engine/delegation.ts:30` | source-verified |

## Full trace

- **Handler.** `operatorQualifiedForOperation` 0.6 floor (src/farmbench/engine/scheduler/index.ts:355-360); `coachWorker` (src/farmbench/engine/worker-performance.ts:132). _[source-verified]_
- **Certification.** No spray/WPS gate is imposed on machine operations (verified absence). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Skill/qualification live with no false certification gate.
