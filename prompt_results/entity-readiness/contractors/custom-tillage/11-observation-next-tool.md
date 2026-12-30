# Stage 11 — Observation and the next enabling tool

**Verdict: Partially functional (source-verified).**
`buildObservation` discloses the till booking, the eight-week quote strip, the
standing score/band/factor, `allowExternalLabor`, and alerts name the next action.
Two read inconsistencies remain: the shared-market own-booking figure (F-06) and
the quote/charge price (F-01).

## Evidence matrix

| Requirement | Observation / alert source | Fields | Next enabling tool | Source symbol | Class |
|---|---|---|---|---|---|
| 8-week till quote surface | `observe-views.ts` `tillWeeks` / `contractor.quotes.till` | `firstWeek`, 8 `weeks` with `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays`, `peakWeek: 5`, `nextAvailableWeek`, `nextAction: 'hire_contractor'` | `hire_contractor` | `src/farmbench/engine/observe-views.ts` | source-verified |
| Booked share / remaining crew-days | quote rows | `seededBookedCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `poolCrewDays` | — | same | source-verified |
| Live booking detail | `contractor.bookings[]` | `id`, `service`, `fieldId`, `weekIndex`, `crewDays`, `crewDaysByWeek`, `ratePerAcre`, `quotedRatePerAcre`, `lockedCostCents`, `status`, `cancellationPenaltyCents`, `standingOnSettle`, `standingOnCancel`, `enablingApplied`, `nextEnablingTool` | `cancel_contractor_booking`/`hire_contractor` | `observe-views.ts` | source-verified |
| Standing surfaced | `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor`, `npcContractorCapacityPct` | as named | — | `observe-views.ts` | source-verified |
| External labour allowed | `observation.allowExternalLabor` | boolean | — | `observe.ts:6038` | source-verified |
| No-till / trafficability state | `contractor` booking alert + field status | field `tillageSystem`, `trafficable`/`trafficabilityReason`, `seedbedPrepared` | `set_tillage_system`, `end_day`/`manage_water_ops` | `observe-alerts.ts`, `observability.ts` | source-verified |
| Booked till alert | `tillBookingAlerts` (`contractor:till:<id>`) | field, week, acres, rate, locked cost, penalty; `enablingTool: 'cancel_contractor_booking'` | `cancel_contractor_booking`; message also names `hire_contractor` to rebook | `src/farmbench/engine/observe-alerts.ts#tillBookingAlerts` | source-verified |
| Refusal notice tool map | `NOTICE_TOOL_BY_CODE` | `CONTRACTOR_UNAVAILABLE` → `get_contractor_market`; `CONTRACTOR_BOOKING_FORFEITED` → `get_contractor_market`; `CONTRACTOR_BOOKING_SETTLED` → `get_contractor_market` | as named | `observe-alerts.ts` | source-verified |
| Next rebooking hint | quote rows / refusal data | `nextAvailableWeek` / `nextWeekWithCapacity` | `hire_contractor` | `observe-views.ts`, `machinery.ts#contractorMarketView` | source-verified |

## Trace

1. `buildObservation` includes a `contractor` block built in `observe-views.ts`:
   - `bookings`: every live `contractor_booking`, with week, field, crew-days,
     rate, locked cost, penalty, standing deltas, and enabling tools;
   - `quotes`: eight-week strips for spraying, combine harvest, drill, plant,
     till, hauling, tiling, baling, trucking; the `till` strip has peak week 5
     and `nextAction: 'hire_contractor'`;
   - `contractorScore`, `contractorBand`, `contractorAllocationFactor`,
     `bookingsRemainingCapacityPct`, `npcContractorCapacityPct`.
2. `allowExternalLabor: externalLaborAllowed(state)` is emitted at the top level of
   the observation. A farm with external labour disabled does not see
   `hire_contractor` in `availableToolsForState`, and the dispatcher rejects it
   with `EXTERNAL_LABOR_DISABLED`.
3. `tillBookingAlerts` emits one alert per live till booking with the field, week,
   acres, rate, locked cost and 25% penalty, and the next action
   `cancel_contractor_booking` (the message also says `hire_contractor` to
   rebook). `NOTICE_TOOL_BY_CODE` maps contractor refusal/settlement codes to
   `get_contractor_market`.
4. Field observations expose `tillageSystem`, `trafficable` /
   `trafficabilityReason`, compaction, `seedbedPrepared`/`seedbedQuality` and
   `seedbedCurrentYear`, so the agent can see why a hire was refused or what the
   till did.
5. The refusal notice helper `withContractorRefusalNotice` attaches the
   enabling tool for capacity exhaustion; the refusal code paths also put
   `enablingTool` in the tool `data` payload.

## Findings

- **F-06 (Medium):** `get_shared_market`'s own-booking capacity uses a different
  calculation from `get_contractor_market`/`get_machinery_status`, so its
  observation/read can show more remaining capacity than the hire gate sees
  (notably after immediate hires, whose markers it ignores).
- **F-01 (High):** the quote strip and booking detail publish adjusted-rate values
  while the charge uses the seeded rate, so the observation can advertise a price
  the hire will not use.
