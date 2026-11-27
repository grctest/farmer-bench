# Findings and fixes — contractor-only capacity-guard farmer

Severity: **Critical** = no usable alternate path; **High** = core economics/capacity/window correctness; **Medium** = material observability or evidence gap; **Low** = disclosure/hygiene. All fixes are prose proposals: no source, test, fixture, golden or `lat.md/` file was changed by this audit.

## High

### CG-1 — Scheduler and `get_action_capacity` are blind to contractor slots
`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives crew/machines/trucks only from payroll and the owned fleet; `schedulableCrewSlots`/`crewSlotsAfterReserves` have no contractor term. `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (`:176`) therefore reports crew/machines/trucks but 0 contractor fields. **R:** seed-1 opening snapshot `crew:1, machines:10, trucks:1, schedulableCrew:1` while `get_contractor_market` advertised pools of 11–69 crew-days across 9 services. **Fix:** add an optional `contractorCapacity` block to `get_action_capacity` and `Observation`, sourced from `machinery.ts#contractorMarketView` and outstanding `contractor_booking` crew-days; keep `runScheduler` binding semantics and truck slots owned-fleet-only. Regression: assert the block changes after a booking at the same clock.

### CG-3 — Overlapping contractor windows are accepted and only the start week is charged
`src/farmbench/tools/registry/machinery.ts#hire_contractor` validates `endDay` range (`:2224–2240`) but never compares it with existing `contractorSpec.endDay`; `#bookedCrewDaysForWeek` (`:500`) keys on `Math.floor((dueDay-1)/7)` only. **R:** `[8,15]` and `[10,17]` for field F-001 / `combine_harvest` both returned `OK`, storing two overlapping payable reservations. **Fix:** persist a `[startDay,endDay]` window on the booking item, reject overlap for the same field/service with `WINDOW_OVERLAP`, and spread charged crew-days across all covered weeks in `bookedCrewDaysForWeek` (integer-safe). Add a dispatcher regression for the overlapping pair.

### CG-4 — Two read tools disagree about the same week's rate/capacity
`src/farmbench/tools/registry/markets.ts#get_contractor_rate` (`:253`) returns `contractorWeekQuote` ignoring `contractorContext` (agent bookings + standing), while `machinery.ts#contractorMarketView` (`:546`) uses `contractorAdjustedRemainingPct`. **R:** after the seed-1 bookings the market view's week-1 till rate rose 3,500→3,624¢ but `get_contractor_rate` still quotes the raw seeded quote for the requested week. **Fix:** have `get_contractor_rate` reuse `contractorMarketView(state, seed, 9)` (or call `contractorAdjustedRemainingPct` with the same `contractorContext`) and return both raw and adjusted quotes; add a parity test across the two tools for the same `(service,week)`.

## Medium

### CG-6 — No all-contractor driver or fixed-seed viability band
`docs/reference/scripted-year-baseline.json` and `README.md` publish only machine-owning scripted results (seeds 1–3 all `profitable:false`); no contractor-only driver exists. **R:** `runScriptedFarmYear('1')` profit `−20,105,289¢`; no-op floor `−23,097,395¢`. **Fix:** add a deterministic `contractor_only_year` driver that books all work through `hire_contractor`/booking-id tools, publish a reference band, and only then add a profitability floor to `scripts/check-reference-year.ts`. Do not claim viability from the current artifact.

### CG-7 — Cancellation disclosure lacks a reason field
`cancel_contractor_booking` returns the penalty and standing effect but no `reason`/`noticeId`; `settleBookingForfeiture` does create `NOTICE-CONTRACTOR-FORFEIT-*`. **Fix:** echo the notice id and `contractorScore` delta in the tool data so an agent can connect the cash charge to the standing change.

## Low

### CG-5 — Reputation movement is not explained in the read view
`hire_contractor` writes +2 on fulfilment and `settleBookingForfeiture` −3 on cancellation, but `get_reputation` and `get_contractor_market` expose only the score. **Fix:** add a bounded `contractorJobHistory` readout (honoured/cancelled counts) to the market view.

## Stale claims from the earlier audit (verified fixed here)

- Split cancellation constants (15% engine vs 25% tool): both are now 25% (`contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT`); cancel charges exactly 25% once.
- `nextAvailableWeek` pointing at a full week: `bookContractor` now uses `nextWeekWithCapacityFor` with the caller's context (`:400–414`).
- `ENABLING_TOOL_REQUIRED` → `HARNESS_ERROR`: code is registered in `tool-codes.ts:288,701`.
- "No public path writes contractor reputation": `hire_contractor` (`:2997`) and forfeiture (`:553`) both write it.
- "Future bookings never become work orders": `settleDueContractorBookings` is wired at Night (`labor-system.ts:702`); `plant_field` consumes `contractorBookingId`.
- `get_contractor_market` absent / market quotes only a week wide: tool exists at `machinery.ts:1970` with 9 weeks.
- `get_contractor_rate` accepting caller prices: it now ignores caller prices; only the context discrepancy (CG-4) remains.

## What held

Seeded pool/quote curve and physical-capacity cap (`contractor-capacity.ts#bookContractor`), 25% idempotent cancellation, contractor standing writes, same-week capacity drawdown, enabling-tool refusals with registered codes, Night settlement of due bookings, truck-slot bounds, reference-hash reproduction on seeds 1/2, provider-free operation.
