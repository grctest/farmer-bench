# Stage 2 — Best and worst working conditions and assignment

**Stage verdict: Partially functional.** Assignment reads specialty/condition/weather in `operatorQualifiedForOperation`; some conditions (cold start, lay-up, trafficability) are applied in execution rather than as a pre-bind rejection.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | gates |
| Executed | PASS | binding |
| Effective | PARTIAL | partial prebind |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `operatorQualifiedForOperation` requires specialty + min skill 0.6 | `engine/scheduler/index.ts:328-355` | source-verified |
| `GROUNDED_CONDITION=40`, `MACHINE_SERVICE_INTERVAL_HOURS`, `coldStartFailureRisk`, lay-up, 5 L reserve | `engine/machinery.ts:509,214,1307,1120` | source-verified |
| `machineGrounded` | `engine/machinery.ts:577` | source-verified |

## Full trace

- **Handler.** Grounded machine rate 0 and binding gate. _[source-verified]_

## Consequence

Bad conditions often penalise execution rather than reject; documented nuance.
