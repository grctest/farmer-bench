# Stage 06 — Wear, service and breakdown

**Stage question:** Is wear applied per deep pass, is service due at 100 h/500 km, and is breakdown hazard (including the shank structural curve) live and capped?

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
| Breakdown hazard + 0.6 cap | `engine/machinery.ts:317-328`; `machinery-system.ts:444-448` | source-verified | true |
| Shank structural break, deep x1.5 | `engine/machinery-system.ts:1685-1710` (`tillageImplementBreakageHazard`) | source-verified | true |
| Work-rate factor | `engine/machinery.ts:374-388` | source-verified | true |

## Trace

Scheduler hours -> Night machinery pass -> `applyMachineWear` -> `breakdownHazard` + neglect + cold, capped 0.6 -> `tillageImplementBreakageHazard` on the implement for `deep_till` -> `rollBreakdown` -> out-of-service or continue -> persisted.

## Specifics and gaps

- A deep pass multiplies the shank break hazard by 1.5, so abrasive subsoiling has a materially higher implement failure rate than shallow tillage.
