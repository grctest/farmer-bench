# Stage 11 — Observation and the next enabling tool

**Status:** Partial (source-verified). **Evidence class:** source-verified.

## Intent

`buildObservation` and `runTick` must disclose:
- the 8-week quotes, booked share, remaining crew-days, booked week and field,
  locked cost;
- that the service is recorded-only;
- whether external labour is allowed.

Alerts should name the next action: wait for grain to be in store, rebook
within the horizon, meet the quote, run the real delivery path under the right
driver rules, or cancel and pay the penalty.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 8-week trucking quotes in observation | `truckingWeeks = quoteWeeksFor('trucking', truckingFirstWeek)` (length 8) under `contractor.quotes.trucking` — `observe-views.ts` | source-verified |
| Booked share / remaining days | quote spread retains `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays` | source-verified |
| Bookings disclosed | `contractor.bookings[]` carries `id`, `service`, `fieldId`, `weekIndex`, `weekEndIndex`, `crewDays`, `crewDaysByWeek`, `ratePerAcre`, `lockedCostCents`, `recordedOnly`, `nextEnablingTool`, `cancellationPenaltyCents`, `enablingApplied` — `observe-views.ts` | source-verified |
| Recorded-only disclosed | `recordedOnly` field on each booking row | source-verified |
| Next enabling tool | `nextEnablingTool: 'haul_load'` for trucking | source-verified |
| External labour disclosed | `allowExternalLabor` top-level observation field — `observe.ts` | source-verified |
| Standing/band disclosed | `contractorScore`, `contractorBand`, `contractorAllocationFactor` in observation | source-verified |
| Settlement notice names next step | `CONTRACTOR_BOOKING_SETTLED` message includes `no grain moved; deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot` — `coop-system.ts` | source-verified |
| Settlement does NOT claim delivery | Notice explicitly says recorded only; no inventory change | source-verified |
| **Trucking-specific alert** | **Missing**: `contractorBookingAlerts` covers baling, plant/drill and combine_harvest, `tillBookingAlerts` covers till; no trucking (or hauling/spraying) alert — F-03 | source-verified |
| Observation type drift | `Observation.contractor.quotes` type only declares spraying/combineHarvest/till/drill while runtime emits hauling/tiling/baling/trucking — F-04 | source-verified |
| `contractorSpec` type drift | `ScheduledItemState.contractorSpec` omits `startDay` though persisted — F-05 | source-verified |

## Complete trace (stage 11)

- **Public tool / action** — `buildObservation` (observation), `runTick`
  (night settlement notices), `get_machinery_status`, `get_contractor_market`,
  `get_shared_market`, `get_labor_status`.
- **Schema** — observation object contract defined in `observe.ts`;
  `contractor.quotes` and `contractor.bookings`.
- **Availability** — observation is always available; quote reads `*`.
- **Handler** — `observe-views.ts` `buildContractorObservation`-style block;
  `observe.ts#buildObservation`; `observe-alerts.ts#contractorBookingAlerts`
  and `tillBookingAlerts`; `coop-system.ts` settlement notices.
- **Engine mutation** — observation reads only; `runTick` settlement writes
  notices/int/scheduled.
- **Scheduler/Night caller** — `runTick` invokes `settleDueContractorBookings`;
  `buildObservation` renders the result.
- **Persisted state / invariants** — observation is derived; booking rows read
  persisted `contractorSpec`/`effectKind`.
- **Observation / alert** — booking rows with `recordedOnly` and
  `nextEnablingTool`; quote strips; `allowExternalLabor`; no trucking-specific
  alert (F-03).
- **Ledger / NAV** — observation reads `navCents`; no mutation.
- **Exact source symbols** — `buildObservation`, `observedContractorBlock`
  (local), `contractorBookingAlerts`, `tillBookingAlerts`,
  `scheduledDeadline`, `CONTRACTOR_BOOKING_SETTLED`.

## Findings

- **F-03 (Low/Medium)** — no trucking-specific alert. A pending trucking
  booking appears in `contractor.bookings` and the generic `scheduledDeadline`
  list, so the agent still has the next-tool hint, but the alert channel that
  names `haul_load`/`cancel_contractor_booking` for baling/till does not exist
  for trucking. Fix: add a `trucking` branch in
  `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts` mirroring
  `tillBookingAlerts`, naming `haul_load` as the enabling tool and
  `cancel_contractor_booking` with the 25% penalty.
  - Positive regression: a booked trucking window produces an alert with
    `enablingTool === 'haul_load'` and the penalty amount.
  - Negative regression: settling/cancelling the booking removes the alert.
- **F-04 (Low)** — `Observation.contractor.quotes` type omits
  `hauling`/`tiling`/`baling`/`trucking`; runtime already publishes them. Fix
  the interface in `src/farmbench/engine/observe.ts` (and any mirrored
  consumer types) so strict type consumers can read `quotes.trucking`.
  - Positive regression: a TS consumer can access `quotes.trucking.weeks[0]`.
  - Negative regression: nothing changes at runtime; existing hashes unchanged.
- **F-05 (Low)** — `ScheduledItemState.contractorSpec` omits `startDay`; the
  handler persists it. Fix: add `readonly startDay?: number` to
  `src/farmbench/engine/state/record-state.ts`.
  - Positive regression: observation can read `spec.startDay` without casts.
  - Negative regression: existing bookings without `startDay` still compile
    (optional field).
