# Stage 06 — Wear, service and breakdown

**Stage question:** Is wear applied by the shared formula, service due at 100 h/500 km, and breakdown hazard live and capped?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Wear formula, 5-point cap | `engine/machinery.ts:276-315` | source-verified | true |
| Cold 4 / mild 0.5 | `engine/machinery.ts:181`; `machinery-system.ts:449-450` | source-verified | true |
| Service 100 h / 500 km | `engine/machinery.ts:252`, `:642`, `:257` | source-verified | true |
| Maintenance 2% + 12,000¢ | `engine/machinery.ts:253-273` | source-verified | true |
| Breakdown hazard and 0.6 Night cap | `engine/machinery.ts:317-328`; `machinery-system.ts:444-448` | source-verified | true |
| Work-rate factor | `engine/machinery.ts:374-388` | source-verified | true |

## Trace

Scheduler hours -> Night machinery pass -> `applyMachineWear` on tractor and cultivator -> `breakdownHazard` + neglect + cold, capped -> `rollBreakdown` -> out-of-service or continue -> persisted.

## Specifics and gaps

- Both power unit and implement wear on the same hours; the implement also rolls the structural break curve.
