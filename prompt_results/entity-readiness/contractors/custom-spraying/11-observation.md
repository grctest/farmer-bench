# Stage 11 - Observation and the next enabling tool

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** The observation discloses the seeded 8-week quote strip for spraying, the farm's booked share, remaining crew-days, booked week/field, locked cost, whether a bound enabling order has run and whether external labour is allowed. What it does not disclose is the next action for a spraying booking: no spraying-specific alert exists, the booking's `nextEnablingTool` is null, and the scheduled deadline carries no enabling tool. Exhausted weeks publish a 0¢/acre quote instead of a refusal-shaped value.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| `buildObservation`/`runTick` disclose 8-week quotes | `sprayingWeeks` 8 entries (`src/farmbench/engine/observe-views.ts:5542-5569`); exposed through `contractor.quotes.spraying` (`:5738-5744`), returned by `buildObservationTail` (`:6058`); committed test asserts 8 (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:350-352`) | source-verified / committed-artifact | Pass |
| Booked share disclosed | `bookedCrewDays = quote.bookedCrewDays + farm bookings`, `remainingCapacityPct` (`observe-views.ts:5518-5540`) | source-verified | Pass |
| Remaining crew-days disclosed | `availableCrewDays` via `contractorAvailableCrewDays` (`observe-views.ts:5536-5539`) | source-verified | Pass |
| Booked week and field disclosed | `contractor.bookings[]` `weekIndex`, `fieldId`, `service`, `crewDays` (`observe-views.ts:5466-5505`) | source-verified | Pass |
| Locked cost disclosed | `lockedCostCents`, `ratePerAcre`, `cancellationPenaltyCents` (`observe-views.ts:5476-5495`) | source-verified | Pass |
| Whether the enabling application ran | `enablingApplied` (complete spray/plant order with matching field and booking id) (`observe-views.ts:5496-5503`) | source-verified | Pass |
| Whether external labour is allowed | `allowExternalLabor: externalLaborAllowed(state)` (`src/farmbench/engine/observe.ts:4376`) | source-verified | Pass |
| `ENABLING_TOOL_REQUIRED` points to `spray_field` | Immediate refusal data (`hire-contractor.ts:1014-1021`); `NOTICE_TOOL_BY_CODE.ENABLING_TOOL_REQUIRED = 'spray_field'` (`observe-alerts.ts:4407`) | source-verified | Pass |
| The next action for a spraying booking is named | `nextEnablingTool` is null for spraying bookings (`observe-views.ts:5439-5453`: only combine-not-mature, plant/drill and recorded-only get one); `scheduledDeadline` names `plant_field` only for plant/drill (`observe-alerts.ts:546-572`); booking alerts cover till, baling and plant/drill but not spraying (`observe-alerts.ts:2898-2976`) | source-verified | Fail (CSP-10) |
| The gate that closed is named | `spray_field` refusals carry block lists or reason codes (`registry-work-orders.ts:2231-2251`); the booking forfeiture notice does not say which gate failed | source-verified | Partial |
| Rebook 9 weeks ahead / wait / meet the quote / cancel are visible options | `nextAvailableWeek` in market reads (`machinery.ts:490-495`); cancel penalty on the booking row; but no spray-specific hint before forfeiture | source-verified | Partial |
| 0% capacity is not published as a 0¢ price | `quotedRateCents: 0` at zero remaining (`observe-views.ts:5532-5535`; `machinery.ts:436-438`; `contractor-capacity.ts:350-353`) | source-verified | Fail (CSP-13) |

## Full trace

- **Public tool/action and schema**: `get_observation` (implicit), `get_machinery_status`, `get_contractor_market`, `get_shared_market`.
- **Registration and availability**: the contractor block is part of `buildObservationTail` called from `buildObservation` (`observe-views.ts:4896, 6058`; `observe.ts:4098, 4624`).
- **Handler**: `observe-views.ts` contractor projection; `observe-alerts.ts` deadline/alert helpers.
- **Engine mutation**: none - read-only projection.
- **Scheduler/Night caller**: not applicable; notices are written by settlement and surfaced through `buildObservation`.
- **Persisted state and invariants**: reads `scheduled[]`, `reputation`, field stands; writes nothing.
- **Observation/alert**: `contractor.quotes.*`, `contractor.bookings[]`, `contractor.contractorScore/Band/AllocationFactor`, `npcContractorCapacityPct`.
- **Ledger/NAV settlement**: none.
- **Exact symbols**: `buildObservationTail`, `contractorWeekQuote`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`, `scheduledDeadline`, `noticeEnablingTool`.
- **Evidence class**: source-verified; committed-artifact for the 8-week and `enablingApplied` pins.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | N/A (read) |
| Effective | Pass - values derive from the same state the gate uses |
| Observable/recoverable | Partial - facts visible, next action mostly absent for spraying |
| Settled/durable | N/A |
| Repeatable/economical | N/A |

## Assessment

Most of the disclosure checklist passes. The gap is guidance, not data: an agent can see `enablingApplied: false` on a spraying booking but is never told that it must run `spray_field` with that booking id before the due Night, nor is there an alert row like the till/plant ones. The quote strip is also misleading at exhaustion (`0` cents/acre) and at high standing (uncapped `availableCrewDays` in the machinery view - see stage 3). These are recoverable with clearer, refusal-shaped values and one spraying alert.
