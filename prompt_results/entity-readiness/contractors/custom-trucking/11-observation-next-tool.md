# Stage 11 — Observation and the next enabling tool

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: do `buildObservation` and the tick disclose the 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, recorded-only status and whether external labour is allowed, and do alerts name the next action (wait for grain, rebook, meet the quote, run the delivery under driver rules, or cancel and pay the penalty)?

**Stage result: Partial.** Observation publishes all the required fields for trucking bookings and quotes, and the booking row carries `nextEnablingTool`/`cancellationPenaltyCents`. Two drifts remain: the `Observation.contractor.quotes` TypeScript type lists only four of the nine emitted services (TRK-L3), and there is no trucking-specific alert naming the delivery path (TRK-L11). The booked share it shows is also not the share the gate uses (TRK-M1) and `bookedCrewDays` is re-derived (TRK-M6).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Observation publishes 8-week quotes for trucking | source-verified | `observe-views.ts#buildObservationTail` (5731-5735, 5800-5807); `quoteWeeksFor` (5509-5541) | Pass |
| Booked share and remaining crew-days are published | source-verified | Week rows carry `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays` (5509-5541) | Pass |
| Booked week, field and locked cost are published | source-verified | Booking rows (5466-5487): `weekIndex`, `fieldId`, `crewDays`, `lockedCostCents`, `ratePerAcre` | Pass |
| Recorded-only status is published | source-verified | (5445-5453, 5492) | Pass |
| The next enabling tool is published for a trucking booking | source-verified | (5451-5453): `haul_load`; hire response (1289-1294) | Pass |
| External labour availability is published | source-verified | `observe.ts#buildObservationTail`/observation `allowExternalLabor` (observe.ts 2724, 4376) | Pass |
| Cancellation penalty is published | source-verified | Booking row (5493-5495) | Pass |
| The published booked share equals the gate's booked share | source-verified | Observation counts whole `crewDays` at the `dueDay` week (5435, 5518-5523); the gate prorates the written window (hire-contractor 113-140) | Fail (TRK-M1) |
| `bookedCrewDays` is the seeded + own booked count | source-verified | `machinery.ts#contractorMarketView` (479-482) re-derives from adjusted remaining | Fail (TRK-M6) |
| The `Observation` type covers every emitted quote | source-verified | `observe.ts` `Observation.contractor.quotes` (3289-3328) declares spraying/combineHarvest/till/drill; the builder emits nine services (5736-5807) | Fail (TRK-L3) |
| A trucking booking alert names the next action | source-verified | `observe-alerts.ts#contractorBookingAlerts` (2921-2976) covers baling/plant/drill; `#tillBookingAlerts` (2898-2919) till; `#scheduledDeadline` (546-572) adds `enablingTool` only for plant/drill | Fail (TRK-L11) |
| `runTick` itself discloses quotes | source-verified | `runTick` (`tick.ts` 83-120) runs systems and invariants; `observation` is a reporting slot with no tick-system factory (`simulation.md#Tick ordering`) | Not applicable (observation is rebuilt per round) |

## Full trace

- **Public tool/action and schema.** `get_observation`, `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `get_labor_status` (`crewPool`, recorded-only bookings).
- **Registration and availability predicate.** Observation is the reporting pass; the reads are phase `*`.
- **Handler.** `buildObservation` → `buildObservationTail` (`observe-views.ts` 4896-...); `contractorMarketView`; `sharedMarketReport`.
- **Engine mutation.** Observation mutates nothing (reporting pass).
- **Scheduler/Night caller.** The `observation` slot is reserved; the provider loop rebuilds the view per round.
- **Persisted state and invariants.** Observation reads `state.scheduled`, `state.reputation`, `state.runConfig`, `state.workOrders`.
- **Observation/alert.** Contractor slice (quotes, bookings, score, band, allocation factor, `bookingsRemainingCapacityPct`, `npcContractorCapacityPct`); alerts/deadlines as above.
- **Ledger/NAV settlement.** None.
- **Exact source symbols.** `buildObservation`, `buildObservationTail`, `quoteWeeksFor`, `Observation.contractor`, `contractorBookingAlerts`, `tillBookingAlerts`, `scheduledDeadline`, `allowExternalLabor`.
- **Evidence class.** source-verified. No runtime probe.

## Stage findings

- **TRK-M1 (Medium)** and **TRK-M6 (Medium)** as they appear in the observation.
- **TRK-L3 (Low)** — observation quote type drift.
- **TRK-L11 (Low)** — no trucking booking alert names the delivery path.

## Stage verdict

The observation is rich and honest about recorded-only status; it does disclose every required field for a trucking booking. The type drift and the absent trucking alert are Low, but the booked-share mismatch is a real planning hazard.
