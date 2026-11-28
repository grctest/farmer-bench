# Stage 4 — Scheduling Capacity And Fatigue

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools once |
| Reachable | PASS | duty gate reachable |
| Executed | PASS | worker committed gate live |
| Effective | PARTIAL | over-capacity queue partly |
| Observable/recoverable | PASS | fatigue observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate binding/execution | `src/farmbench/engine/scheduler/index.ts:338-340,372-377` | source-verified |
| `task-assignments` noShow/reliability, `ORG_OWNER_ID` delegation authority | `src/farmbench/engine/task-assignments.ts:409,422; src/farmbench/engine/delegation.ts:30` | source-verified |

## Full trace

- **Handler.** `workerCommittedToSprayDuty` (src/farmbench/engine/scheduler/index.ts:325-327), daily shift cap (src/farmbench/engine/scheduler/index.ts:318-322). _[source-verified]_
- **Night caller.** Recovery conditional (src/farmbench/engine/labor-system.ts:1015+). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Standing duty and daily cap are enforced; capacity overflow activation is partly modelled.
