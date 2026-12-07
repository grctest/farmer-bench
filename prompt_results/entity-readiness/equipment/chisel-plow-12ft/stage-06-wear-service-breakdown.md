# Stage 06 — Wear, service and breakdown

**Stage question:** Does `applyMachineWear` add `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`, is service due at 100 h/500 km, and is `breakdownHazard` live and capped?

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
| Wear formula with 5-point cap | `engine/machinery.ts:276-315` (`applyMachineWear`) | source-verified | true |
| Cold wear multiplier is 4, mild 0.5 | `engine/machinery.ts:181`; `engine/machinery-system.ts:449-450` | source-verified | true |
| Service interval 100 h and 500 km | `engine/machinery.ts:252`, `:642`; `machineHoursUntilService` `:257` | source-verified | true |
| Maintenance cost 2% + 12,000¢ | `engine/machinery.ts:253-273` | source-verified | true |
| `breakdownHazard` = min(.25, .01 + .15·cond·hours) | `engine/machinery.ts:317-328` | source-verified | true |
| Night combined cap 0.6 | `engine/machinery-system.ts:444-448` | source-verified | true |
| Work-rate factor 1 / 0.8-0.9 / 0 | `engine/machinery.ts:374-388` | source-verified | true |
| Implement-specific structural break curve | `engine/machinery-system.ts:1685` (`tillageImplementBreakageHazard`) | source-verified | true |

## Trace

Scheduler progresses hours -> machinery Night pass matches the order's power unit and working implement (`machinery-system.ts:330-360`) -> `applyMachineWear` per machine -> condition/resale recomputed via `withRecomputedResale` -> `breakdownHazard` plus neglect and cold uplift -> capped 0.6 -> `rollBreakdown` -> out-of-service or continued -> `machineWorkRateFactor` read in `machinePhysicsForOrder` -> persisted condition/hours.

## Specifics and gaps

- Both the tractor and the plow accrue wear for the same progressed hours; the plow additionally rolls `tillageImplementBreakageHazard` on the Night phase.
- Prompt drift: the prompt says cold-season wearFactor 2. Current source is `COLD_WEAR_MULTIPLIER = 4`. This is a documentation drift, not a missing loop.
