# Stage 4 — Scheduling, capacity, queue wait and fuel

**Stage verdict: Partially functional.** `capacityResourcesForState` budgets driver hours and daily shift cap; elevator queue and fuel reserve are enforced in the load path but not all surfaced as pre-commit numbers.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | capacity tools |
| Reachable | PASS | inputs |
| Executed | PASS | binding |
| Effective | PARTIAL | queue/fuel partial |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `capacityResourcesForState` and `workerWithinDailyShiftCap` | `engine/scheduler/capacity.ts:194; labor.ts:323` | source-verified |
| 5 L fuel reserve floor | `engine/machinery.ts:1120` | source-verified |
| Haul queue booking | `engine/harvest-logistics.ts / storage-logistics.ts` | committed-artifact |

## Full trace

- **Public tool + schema.** Haul work-order tools. _[source-verified]_
- **Handler.** Multi-stop day bounded by absolute-day seam. _[source-verified]_

## Consequence

Over-capacity requests bind or reject; queue/fuel detail not fully observable.
