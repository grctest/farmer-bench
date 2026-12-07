# Stage 3 — Custom crews

`manage_harvest action=crew` (`M/A/E`) vs `hire_contractor` (`M/A/E`,
`startDay`/`bookOnly`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | crew branch `src/farmbench/tools/registry/harvest-logistics.ts:53-90`; `hire_contractor` `src/farmbench/tools/registry/machinery/hire-contractor.ts` |
| Reachable | Pass | source-verified | cash required (`INSUFFICIENT_FUNDS`) |
| Executed | Pass | source-verified | `bookCustomCrew` `src/farmbench/engine/harvest-logistics.ts:117-204`; `bookContractor` `src/farmbench/engine/contractor-capacity.ts:354-431` |
| Effective | Partial | source-verified | `handHarvestCrewCovers` gates hand harvest `src/farmbench/tools/registry-work-order-harvest.ts:175-188` (V33-02 resolved); no field work created by the booking itself |
| Observable | Pass | source-verified | `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` and `enablingTool` (`registry-work-order-harvest.ts:585-604`) |
| Settled/durable | Pass | source-verified | immediate ledger debit `contractor_expense`/cash (`harvest-logistics.ts:161-173`) |
| Repeatable | Partial | source-verified | no cancellation/expiry of `manage_harvest` crews |

## Trace

- Window validation: `startDay >= clock.day && startDay <= 365`, `days >= 1`,
  overlap checked only against `logisticsFor(state).crews`
  (`harvest-logistics.ts:128-148`) — not against contractor-market bookings.
- Cost: `max(45,000 × days, costCentsPerAcre × acres)` (`:149-157`).
- Contractor market: capacity pool, quoted rate, cancellation penalty
  (`src/farmbench/engine/contractor-capacity.ts:311-514`).
- Scheduler/Night: `settleDueContractorBookings` is called by
  `src/farmbench/engine/labor-system.ts:516` (live caller confirmed).
- Persisted state: `CustomCrewBooking[]` capped at 8; contractor bookings in
  coop/finance seams.
- Ledger/NAV: immediate debit for `manage_harvest`; scheduled items for
  `hire_contractor`.
- Source symbols: `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew`,
  `src/farmbench/engine/contractor-capacity.ts#bookContractor`.

Stage verdict: **partially functional** (M2).
