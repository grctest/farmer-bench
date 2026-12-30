# Stage 11 — Observation and the next enabling tool

Status: **partially functional**. `buildObservation` publishes quotes, bookings, scores and `allowExternalLabor`, and the read tools expose their own enabling hints. However, a booked spraying window carries no `nextEnablingTool`, no alert, and the spraying quote strip omits `nextAvailableWeek`, `yearIndex`, arena share and marker drawdown (F3, F5, F6).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| 8-week quotes | `contractor.quotes.spraying.weeks` has 8 rows (`sprayingFirstWeek + 0..7`); `weeks` include `poolCrewDays`, `seededBookedCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays` | source-verified |
| Booked share | `bookedCrewDays` = seeded + own scheduled bookings; `seededBookedCrewDays` exposes the seeded component | source-verified |
| Remaining crew-days | `availableCrewDays` and `remainingCapacityPct` on each row; `bookingsRemainingCapacityPct` at block level | source-verified |
| Booked week and field | `contractor.bookings[].weekIndex`, `weekEndIndex`, `crewDays`, `crewDaysByWeek`, `fieldId`, `dueDay`, `dueYearIndex` | source-verified |
| Locked cost | `bookings[].amountCents`, `lockedCostCents`, `ratePerAcre`, `quotedRatePerAcre`, `cancellationPenaltyCents` | source-verified |
| Enabling application ran | `bookings[].enablingApplied` true when a completed `spray_field`/`plant_crop` on the same field carries the matching `bookingId` | source-verified |
| External labour allowed | Top-level `allowExternalLabor: externalLaborAllowed(state)` | source-verified |
| Score and band | `contractorScore`, `contractorBand`, `contractorAllocationFactor`, `npcContractorCapacityPct` | source-verified |
| Spraying booking next tool | For spraying, `enablingTool` is null and `nextEnablingTool` falls through to null; the only spraying `nextAction: 'spray_field'` is on the market quote block, not on the booked row (F3) | source-verified |
| Spraying booking alert | `observe-alerts.ts#contractorBookingAlerts` covers `baling`, `plant`/`drill`, `combine_harvest`; `till` has a separate `tillBookingAlerts`; there is no `spraying` alert → F3 | source-verified |
| Spraying quote strip fidelity | `sprayingWeeks` calls `contractorWeekQuote(seed, 'spraying', weekIndex)` without `yearIndex`; `contractorAdjustedRemainingPct` omits `npcBookedSharePct` and `bookedCrewDaysForWeek` marker drawdown → F5 | source-verified |
| Missing next-slot | `quotes.spraying` has no `nextAvailableWeek` or `nextWeekWithCapacity` field → F3 | source-verified |
| Enabling code alert mapping | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `ENABLING_TOOL_REQUIRED: 'spray_field'`, `CONTRACTOR_UNAVAILABLE: 'get_contractor_market'`, `CONTRACTOR_BOOKING_FORFEITED: 'get_contractor_market'` | source-verified |
| Productless immediate refusal notice | The tool payload carries `enablingTool: 'spray_field'` and a reason naming the missing product/rate; no notice is appended to `state.notices` | source-verified |
| Actionable recovery | `hire_contractor` refusals are non-destructive; a locked booking can be cancelled (`cancel_contractor_booking`), and `get_contractor_market` can rebook a later week | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `buildObservation` contractor block; `get_machinery_status`; `get_contractor_market`; `get_shared_market`; `spray_field` description and `get_spray_stop_status`. |
| Registration / availability predicate | Observation/read tools are `'*'`. |
| Handler | `engine/observe-views.ts` contractor block; `engine/observe-alerts.ts#contractorBookingAlerts`; `engine/observe.ts#buildObservation`. |
| Engine mutation | None — observations are read-only; `runTick` invokes the read report after systems. |
| Scheduler / Night caller | Observation built after Night settlement shows the notice and removes the settled booking; `enablingApplied` reads `workOrders`. |
| Persisted state & invariants | Reads `state.scheduled`, `state.workOrders`, `state.reputation`, `state.programsState.funds` markers and counters. |
| Observation / alert | See evidence matrix; spending booking row is present but lacks the spraying-specific next tool/alert. |
| Ledger / NAV settlement | Observation does not post; it reflects ledger/cash and the locked liability through `bookings[].lockedCostCents`. |
| Exact source symbols | `engine/observe.ts#buildObservation`; `engine/observe-views.ts#buildObservationTail` (contractor block, `sprayingWeeks`, `contractorBookings`); `engine/observe-alerts.ts#contractorBookingAlerts`, `#tillBookingAlerts`, `#NOTICE_TOOL_BY_CODE`, `#noticeEnablingTool`; `engine/contractor-capacity.ts#contractorServiceEnablingTool`. |
| Evidence class | source-verified |

## Required next actions versus what the agent actually sees

| Situation | Source-provided signal | Gap |
|---|---|---|
| In a spray window | `get_contractor_market` / `get_machinery_status` show `quotes.spraying.weeks` and `nextAvailableWeek` | Observation quote strip has no next week; the `nextAction` is only on the quote, not the booking row |
| Booked spraying window pending | Observe `contractor.bookings[]` with `lockedCostCents`, `fieldId`, `weekIndex`, `enablingApplied` | No alert; no `nextEnablingTool: 'spray_field'` (F3) |
| Immediate use rejected | Tool result `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'` | No durable notice; observation does not repeat it (F3) |
| Rate below quote | `VALIDATION_ERROR` with `quotedRatePerAcre` | The published quote may itself be lower than that figure when standing/arena/prior bookings apply (F2) |
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` + notice | The quote surface's `nextAvailableWeek` may not absorb the field's crew-days (F11) |
| Booking unfulfilled at due Night | `CONTRACTOR_BOOKING_FORFEITED` notice with `enablingTool: 'spray_field'` | No pre-due alert; no deferral for an in-flight order (F3, F10) |

## Notes

- The observation's `contractor.quotes.spraying.weeks` rows do include `nextAction: 'spray_field'` at the block level, which partially compensates for the missing per-booking field, but the booked row itself is what an agent inspects when deciding whether to cancel or retry.
- `buildObservation` does not include the seed in its option type; callers that omit `options.seed` get the `farmbench` fallback, which can diverge from the run's quotes. (Same class as the `sprayingWeeks` yearIndex omission.)
- Recommendation for the agent-facing surface: add `nextEnablingTool: 'spray_field'` to a pending spraying booking and add `contractor:spraying:<id>` alerts mirroring the plant/combine alerts.
