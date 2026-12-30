# Contractor fallback when capacity is short.

## Scope

Verify that when no qualified operator or machine is available, the scheduler can route the operation to a contractor with a posted cost and capacity limit, rather than silently dropping the work. Check that contractor capacity, cost and availability are visible, that a contractor cannot bypass the same crop and setting gates, and that the fallback reaches `buildSettlementTicket`-style or ledger settlement for its cost.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `tools/registry/machinery/hire-contractor.ts#hire_contractor`, `markets.ts#quote_custom_job`/`accept_custom_job` | source-verified | Pass |
| Reachable | `bookContractor` capacity pool + `CONTRACTOR_SERVICE_FOR_OPERATION` mapping | source-verified | Pass |
| Executed | Scheduler emits `CAPACITY_SHORTFALL` notice naming `hire_contractor`; does **not** auto-route | source-verified | Partial |
| Effective | `bookContractor` caps crews, rejects oversell with `CONTRACTOR_UNAVAILABLE`; `applyContractorBookings` draws capacity | source-verified | Pass |
| Observable | `crewPoolStatus`, contractor market quote, `CAPACITY_SHORTFALL` notice | source-verified | Pass |
| Settled | `settleDueContractorBookings` posts `contractor_expense`; `scoring.ts` carries booked contractor payable in NAV | source-verified | Pass |

## Trace

- When no operator/machine is free the scheduler keeps the order queued and, once
  per order, emits `CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'`
  (or `get_action_capacity` when the operation has no contractor service).
- Contractor services covered: harvest, spray, haul, till, plant
  (`CONTRACTOR_SERVICE_FOR_OPERATION`).
- `bookContractor` refuses oversell (`CONTRACTOR_UNAVAILABLE`, with
  `nextAvailableWeek`) and cannot create crews from a caller rate; cancellations
  charge `CONTRACTOR_CANCELLATION_PCT` (0.25).
- Settlement posts to `contractor_expense`; unperformed harvest/spray is deferred.
- **Gap (F-02):** there is no scheduler-driven routing/booking; capacity is
  short until the agent calls `hire_contractor`/`accept_custom_job`.

## Outcome

**Partial.** The contractor market is real, capacity-bounded and settled, but
the fallback is advisory rather than an automatic scheduler path.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
