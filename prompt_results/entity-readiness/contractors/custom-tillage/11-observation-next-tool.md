# Stage 11 — Observation and the next enabling tool

**Verdict: Partial.** Observation discloses the eight-week till quotes, booked share, remaining crew-days, live bookings, locked cost, field tillage/trafficability state, residue and the external-labour policy, and alerts name a next action. But four quote/availability surfaces disagree with each other and with the booking gate.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 11.1 | `buildObservation` includes the contractor block (quotes, bookings, score, band, allocation factor, min booking capacity) | source-verified | `src/farmbench/engine/observe.ts` L3266–3332, L4013, L4098, L4624; `src/farmbench/engine/observe-views.ts` L5432–5820 |
| 11.2 | The till quote strip is 8 weeks with `peakWeek: 5`, `nextAvailableWeek` and `nextAction: 'hire_contractor'` | source-verified | `observe-views.ts` L5680–5775 |
| 11.3 | Live till bookings publish id, field, week, crew-days, locked rate/cost, remaining capacity, penalty and next enabling tool | source-verified | `observe-views.ts` L5432–5505; `src/farmbench/engine/observe-alerts.ts#tillBookingAlerts` L2898–2919 |
| 11.4 | Fields publish `tillageSystem`, `trafficabilityReason`, soil temperature/saturation and `residueKgHa` | source-verified | `observe-views.ts` L3414–3416, L3536, L3431–3433; L3208 |
| 11.5 | `allowExternalLabor` is published | source-verified | `observe.ts` L2724, L4376 |
| 11.6 | `get_machinery_status`/`get_contractor_market` compute `availableCrewDays` without the physical cap; the observation strip uses the capped helper | source-verified | `src/farmbench/tools/registry/machinery.ts` L472–474 vs `observe-views.ts` L5707–5710; `contractor-capacity.ts#contractorAvailableCrewDays` L464–477 |
| 11.7 | Booked crew-days are computed three ways: split by spec window (`hire-contractor.ts` L113–140), full `quantity` by `weekIndex` (`observe-views.ts` L5518–5523), full `quantity` by due-day week (`foundation.ts` L940–949, L976–985; `advanced-systems.ts` L3019–3029) | source-verified | as cited |
| 11.8 | `get_contractor_rate` ignores this farm's bookings and standing and returns only the seeded/NPC quote | source-verified | `src/farmbench/tools/registry/markets.ts` L326–345 |
| 11.9 | At zero remaining capacity, views publish `quotedRateCents: 0` while `contractorRate` represents unavailability as a thrown `RangeError` | source-verified | `machinery.ts` L436–439; `observe-views.ts` L5703–5706; `foundation.ts` L957–960; `commercial-helpers.ts` L20–22 |
| 11.10 | The Night saturated-soil deferral notice tells the agent to use `set_drainage_outlet`, which is not a registered tool; the hire handler says `manage_water_ops action:outlet`, and the notice map says `end_day` | source-verified | `coop-system.ts` L1304; `hire-contractor.ts` L327–329; `observe-alerts.ts` L4414; `src/farmbench/tools/registry/water-operations.ts` L89, L281 |
| 11.11 | Alerts name: rebook 9/8 weeks ahead (`hire_contractor`), meet the quote (`quotedRatePerAcre` in the validation error), change plan (`set_tillage_system`), cancel and pay (`cancel_contractor_booking`) | source-verified | `observe-alerts.ts` L4406–4414; `hire-contractor.ts` L592–600, L309–315 |

## Full trace

- **Public tool/action and exact schema.** `get_observation`; `get_machinery_status`; `get_contractor_market`; `get_contractor_rate`; `get_shared_market`.
- **Registration and availability predicate.** All reads unconditional; the hire gated by external labour.
- **Handler.** Observation views and market read handlers.
- **Engine mutation.** None (reads).
- **Scheduler/Night caller.** Observation system runs last in the tick (`tick.ts#CANONICAL_SYSTEM_ORDER`).
- **Persisted state and invariants.** Reads `state.scheduled`, `state.fields`, `state.reputation`, `state.runConfig`.
- **Observation/alert.** Contractor block; till booking alerts; field state.
- **Ledger/NAV.** None.
- **Exact source symbol.** `contractorMarketView`, `quoteWeeksFor`, `tillBookingAlerts`.
- **Evidence class.** source-verified.

## Findings

- **CT-04 (Medium)** uncapped published availability.
- **CT-05 (Medium)** four disagreeing booked-crew-day/quote computations.
- **CT-15 (Low)** zero capacity published as a zero rate.
- **CT-21 (Low)** unregistered `set_drainage_outlet` in a deferral notice.

## Assessment

The disclosure surface is broad: an agent can see the seeded pool, the NPC booked share, its own bookings, the rate, the peak week, the penalty, the field plan and the weather reason. The weakness is consistency: the number shown as "available crew-days" can exceed what `bookContractor` accepts, the same booking is counted differently on different surfaces, and a zero quote can be misread as free.
