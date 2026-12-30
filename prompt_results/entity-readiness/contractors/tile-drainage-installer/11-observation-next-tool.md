# 11 — Observation and the next enabling tool

**Stage verdict: Partially functional.** Observation publishes the tiling quote strip, live tiling bookings, field drainage/blowout/outlet data and `allowExternalLabor`. Two gaps: no actionable tiling-booking alert (F-06) and the `Observation` contract's `quotes` type omits the runtime `tiling` block (F-09); the quote strip is 8 weeks rather than the prompt's 9.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| 8-week (current source) tiling quote strip in observation | `observation.contractor.quotes.tiling` with `firstWeek`, `weeks[8]`, `peakWeek: 38`, `nextAvailableWeek`, `nextAction: 'hire_contractor'`, `quotedOnDay`; week rows expose `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents` | source-verified |
| Booked share visible | Derived from `bookedCrewDays` / `poolCrewDays`; no named `bookedShare` field | source-verified |
| Remaining crew-days visible | `availableCrewDays` on each quote week; `bookingsRemainingCapacityPct` aggregated; `observation.contractor.npcContractorCapacityPct` | source-verified |
| Booked week and field visible | `observation.contractor.bookings[]`: `service`, `fieldId`, `weekIndex`, `weekEndIndex`, `crewDays`, `crewDaysByWeek` | source-verified |
| Locked cost visible | `bookings[].lockedCostCents`, `ratePerAcre`, `quotedRatePerAcre`, `cancellationPenaltyCents` | source-verified |
| Field drainage / trafficability state | `observation.fields[]` carries `tileInstalled`, `tile`, `tileBlowout`, `tileBlowoutDetail`, `outletBlocked`, `outletControl`, plus drainage risk/waterlogging readouts | source-verified |
| Blowout / outlet status alerts | Blowout alert `drainage:blowout:<field>` names `repair_tile`; outlet state is in field view; `DRAINAGE_NIGHT` notice reports drained mm | source-verified |
| External labour allowed visible | `Observation.allowExternalLabor`; `crewHint` derived from `externalLabourAllowed` | source-verified |
| Alert for a pending tiling booking | **Absent.** `tillBookingAlerts` filters `productId === 'till'`; `contractorBookingAlerts` covers baling/plant/drill/combine; no `tiling` alert is emitted | source-verified |
| Alert names next action for tiling | No tiling alert; the booking row is only visible inside `observation.contractor.bookings` and `get_machinery_status`/`get_contractor_market` | source-verified |
| `runTick` publishes state | `buildObservation` is called by the runner around each tick; `runTick` itself advances systems and checks invariants, with observation as a reporting pass | source-verified |
| Alert for 0% capacity / refusal | `hire_contractor` adds a refusal notice with `get_contractor_market` as enabling hint; `NOTICE_TOOL_BY_CODE.CONTRACTOR_UNAVAILABLE = 'get_contractor_market'` | source-verified |
| Blowout before completion | Floor: tile installed only at settlement; post-install blowout is alerted and repairable | source-verified |
| Observation type declaration | `Observation.contractor.quotes` type lists only `spraying`, `combineHarvest?`, `till?`, `drill?`; runtime emits `tiling` and others (F-09) | source-verified |

## End-to-end trace

- **Tool/action + schema:** `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `get_drainage_status`, `get_status`/observation (the runner exposes the Observation object).
- **Registration/availability:** read tools are phase `*`.
- **Handler/projection:** `src/farmbench/engine/observe-views.ts` builds `contractor` (bookings + quote strips) from `state.scheduled`, `state.reputation`, `contractorWeekQuote`, and `contractorAdjustedRemainingPct`; `observe.ts` adds `allowExternalLabor` and `crewHint`.
- **Engine mutation:** none; observation is a pure projection.
- **Scheduler/Night caller:** runner rebuilds observation per round; Night passes write the notices that the next observation reads.
- **Persisted state and invariants:** observation reads only persisted state; no writes.
- **Observation/alert:** `tile`/`blowout`/`outlet` fields, `observation.contractor.bookings`, quote arrays, `TILE_BLOWOUT`/`DRAINAGE_NIGHT` notices, refusal notices.
- **Ledger/NAV:** observation includes `NAV` and ledger-derived balances from the scorer.
- **Exact symbols:** `buildObservation`, `contractorMarketView`, `contractorWeekQuote`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`, `tillBookingAlerts`, `contractorBookingAlerts`, `domainAlert`, `noticeEnablingTool`, `Observation` (`observe.ts`), `allowExternalLabor`.

## Gaps in this stage

- **F-06 (Medium):** no tiling booking alert in `observe-alerts.ts`; an agent that reads only alerts will not see a pending tiling booking or its cancellation penalty, though the structured observation block does contain it. Fix: include `productId === 'tiling'` in the booking alert builder with `cancel_contractor_booking` and the 25% penalty, matching the `till` alert shape.
- **F-09 (Low):** the declared `Observation.contractor.quotes` type omits `tiling` (and several other runtime quote blocks). Fix: add the `tiling` shape to the type so typed consumers and the UI can read it.
- **F-02 (Medium):** the quote strip is 8 weeks, not 9.
