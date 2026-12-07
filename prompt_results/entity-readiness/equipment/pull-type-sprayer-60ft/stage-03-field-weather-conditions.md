# Stage 03 - Best and worst field and weather conditions

**Stage question:** Do grounded/trafficability gates refuse a wet-field job; do mud/frozen/forced multipliers apply; does the agent see wind, humidity, leaf wetness and forecast rain before committing so the drift notice changes a real decision?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Grounded below 40 | `src/farmbench/engine/machinery.ts#machineGrounded` (705-707), `#GROUNDED_CONDITION` (636) | source-verified | Confirmed |
| Mud/frozen/forced multipliers | `#weatherWearMultiplier` (193-216) | source-verified | Confirmed |
| Spray trafficability in work windows | `src/farmbench/engine/work-windows.ts` (188-290) | source-verified | Confirmed |
| Drift decision authority | `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` (43-70), `#windTowardSensitiveFromBearing` (71-86) | source-verified | Confirmed |
| Wind/rainfast/inversion label reasons | `src/farmbench/tools/work-order-label-checks.ts` (270-333) | source-verified | Confirmed |
| Capacity/boom not in primary observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Gap (Low) |

## Trace

Weather -> work window -> trafficability and spray window. Booking -> label checks (wind, rainfast, inversion, drift) -> `sprayDriftDecision`.

## Source-verified specifics and gaps

- The drift notice is not decorative: wind/inversion/rainfast are label reasons that can price or block the pass (source-verified).
- Boom width and tank levels are not in the primary observation (Low).
