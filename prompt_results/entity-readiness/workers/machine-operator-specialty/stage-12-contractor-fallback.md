# Stage 12 - Contractor fallback when capacity is short

Stage verdict: **Partially functional**.

When no qualified operator or machine is free the order stays queued and the scheduler names the priced fallback, but the fallback is not automatic: the agent must call the contractor tool itself.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Shortfall notice | `CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'` (scheduler/index.ts:1354-1378). |
| Contractor market | `hire-contractor.ts` prices services from the seeded crew pool (contractor-capacity.ts); `bookContractor` refuses when capacity is zero with `CONTRACTOR_UNAVAILABLE` and a `nextAvailableWeek`. |
| Capacity and cost visible | `crewPoolStatus`/`get_hire_market`-style readouts (workforce.ts:1180-1248); lat.md machinery-labor "Crew pools" section. |
| No silent drop | The order remains queued; nothing is paid or lost. |
| Same crop gates | Completion effects run for contractor orders through the same `applyFieldOperationCompletion` path; the contractor supplies its own machine so header gates are not applicable. |
| Settlement | Locked booking cost settled at Night by `settleDueContractorBookings` (coop-system.ts), with cancellation penalty 25%. |

## Findings

- **MO-02 (Low)** - the fallback is advisory: the scheduler never routes the order to a contractor by itself.
