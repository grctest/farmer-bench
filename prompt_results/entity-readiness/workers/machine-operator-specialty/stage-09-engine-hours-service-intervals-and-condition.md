# Stage 9 — Engine hours, service intervals and condition

**Stage verdict: Fully functional.** Engine hours accrue, 100 h service interval is real, condition below 40 grounds the machine, and service cost/downtime are posted.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | machine tools |
| Reachable | PASS | condition gate |
| Executed | PASS | write |
| Effective | PASS | real service |
| Observable and recoverable | PASS | alerts |
| Settled and durable | PASS | posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `GROUNDED_CONDITION=40`, `MACHINE_SERVICE_INTERVAL_HOURS`, `coldStartFailureRisk`, lay-up, 5 L reserve | `engine/machinery.ts:509,214,1307,1120` | source-verified |
| `hoursToService` | `engine/machinery.ts:214` | source-verified |

## Full trace

- **Public tool + schema.** `service_machine`/repair tools. _[source-verified]_
- **Handler.** `applyMachineUse` accrues engine hours. _[source-verified]_
- **Observation.** hours-to-service and condition exposed. _[source-verified]_

## Consequence

No defect in the wear/service loop.
