# Stage 07 — Wear, service and breakdown

**Stage question:** Does `applyMachineWear` compute the capped formula per work period, is service due at 100 h/500 km, and is `breakdownHazard` evaluated live with a disclosed alert?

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
| Service 100 h / 500 km | `engine/machinery.ts:252`, `:642`, `:257` | source-verified | true |
| Maintenance 2% + 12,000¢ | `engine/machinery.ts:253-273`; `machinery-system.ts:2614` | source-verified | true |
| Breakdown hazard and 0.6 cap | `engine/machinery.ts:317-328`; `machinery-system.ts:444-448` | source-verified | true |
| Work-rate factor | `engine/machinery.ts:374-388` | source-verified | true |
| Odometer in unconditional Night pass | `engine/machinery-system.ts:2323` (`applyMachineOdometer`) | source-verified | true |

## Trace

Scheduler hours -> Night machinery pass -> `applyMachineWear` -> `breakdownHazard` + neglect + cold, capped -> `rollBreakdown` -> out-of-service or continue -> `machineWorkRateFactor` -> persisted.

## Specifics and gaps

- The roller is not a header or tillage frame, so it uses the generic power-unit hazard curve on both tractor and implement.
