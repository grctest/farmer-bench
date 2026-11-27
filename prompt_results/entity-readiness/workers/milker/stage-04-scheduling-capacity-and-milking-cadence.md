# Stage 4 — Scheduling, capacity and milking cadence

**Stage verdict: Partially functional.** 2–3 milkings/day and a parlor rate constant are real, and `capacityResourcesForState` budgets work orders; missed milkings are not surfaced as a named night alert.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | capacity tools |
| Reachable | PASS | worker available |
| Executed | PASS | work-order binding |
| Effective | PARTIAL | cadence real |
| Observable and recoverable | PARTIAL | alerts partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Milking cadence 2–3/day modelled (`dailyMilkKg`) | `engine/dairy-operations.ts:62-68` | source-verified |
| `capacityResourcesForState` | `engine/scheduler/capacity.ts:194` | source-verified |
| `milking_parlor` rate constant | `engine/calibration.ts:75,93` | source-verified |

## Full trace

- **Handler.** Work-order hours budget capacity. _[source-verified]_
- **Scheduler / Night.** Dairy health outcomes depend on actual milkings. _[source-verified]_

## Consequence

Cadence is modelled; missed milkings are visible through herd state, not a dedicated worker alert.
