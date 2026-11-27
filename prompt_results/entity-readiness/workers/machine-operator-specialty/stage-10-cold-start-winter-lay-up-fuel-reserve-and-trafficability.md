# Stage 10 — Cold start, winter lay-up, fuel reserve and trafficability

**Stage verdict: Partially functional.** Cold-start risk, lay-up seam, 5 L reserve and trafficability are implemented and consumed in execution; recovery paths exist through public tools.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | machine tools |
| Reachable | PASS | gates |
| Executed | PASS | binding |
| Effective | PARTIAL | execution effect |
| Observable and recoverable | PARTIAL | observations partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `GROUNDED_CONDITION=40`, `MACHINE_SERVICE_INTERVAL_HOURS`, `coldStartFailureRisk`, lay-up, 5 L reserve | `engine/machinery.ts:509,214,1307,1120` | source-verified |
| `coldStartFailureRisk` | `engine/machinery.ts:1307` | source-verified |
| 5 L reserve floor | `engine/machinery.ts:1120` | source-verified |

## Full trace

- **Handler.** An order that would run dry is refused. _[source-verified]_

## Consequence

Some effects are execution penalties rather than pre-bind rejections.
