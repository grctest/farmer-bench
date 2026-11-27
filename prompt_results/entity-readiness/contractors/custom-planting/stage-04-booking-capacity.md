# Stage 4: Booking, lead time and capacity — Custom planting

Verdict: **Partially functional** (source-only). Scope: the single hireable `plant` custom-hire service.

`crewDays = max(1, ceil(acres/10))` at `machinery.ts:2273`/`:2474`; whole-field acres forced at `:2174-2176`; nine-week horizon guard `:2275-2307`; quote floor `:2340-2373`; offers ignored for allocation/rate (`:2363-2373`, `:2502-2509`).



## Evidence matrix

| Claim | Source symbol / line | Evidence class |
|---|---|---|
| Service IDs include `till`/`plant`/`drill` exactly once | `src/farmbench/engine/contractor-capacity.ts#ContractorService, #CONTRACTOR_SERVICE_IDS (20-42)` | source-verified |
| Display names; engine label `Custom tillage`/`Custom planting`/`Custom drilling` | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS (44-57)` | source-verified |
| Base rates 2500/3200/2800 cents per acre | `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS (60-70)` | source-verified |
| Peak weeks 5 (till), 6 (plant), 6 (drill) | `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK (73-83)` | source-verified |
| Season spread 3 weeks | `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS (86)` | source-verified |
| Base pools 30 / 30 / 20 crew-days | `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS (89-99)` | source-verified |
| Weekly pool = base × (0.85 + 0.3 × seeded draw) | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays (121-142)` | source-verified |
| Booked share = gaussian around peak × (0.55 + 0.45 × noise) | `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare (150-175)` | source-verified |
| Rate curve base × (1 + 1.5 × booked²), cap 2.5× | `src/farmbench/engine/commercial-helpers.ts#contractorRate, #CONTRACTOR_RATE_CEILING_MULTIPLE (13,16-29)` | source-verified |
| Quote path delegates to `contractorRate` | `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents (192-197)` | source-verified |
| Reputation factor 0.8 + score/250 capped at physically free crew-days | `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct (483-498); #bookContractor (372-379)` | source-verified |
| 25% cancellation penalty from locked rate × crew-days | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT (102); #cancellationPenaltyCents (440-451)` | source-verified |
| Single `hire_contractor` registry entry, generated closed schema | `src/farmbench/tools/registry/machinery.ts:2003-2012,3116-3119; src/farmbench/tools/registry.ts#TOOL_REGISTRY (578-632), #REQUIRED_TOOL_ARGS:292-295` | source-verified |
| `hire_contractor` hidden when external labour disallowed | `src/farmbench/tools/registry.ts#availableToolsForState (714-733)` | source-verified |
| Night booking settlement +2 / forfeiture -3 | `src/farmbench/engine/coop-system.ts#settleBookingForfeiture (501-559); settlement (1158-1198)` | source-verified |
| Ledger debit once, cash re-derived from ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry (141-196); machinery.ts:2942-2954; coop-system.ts:1158-1178` | source-verified |
| Tick invariants called after every tick | `src/farmbench/engine/tick.ts#runTick (70-104); src/farmbench/engine/state/invariants.ts#assertStateInvariants (104-161)` | source-verified |

## Complete trace

| Layer | Current-source trace |
|---|---|
| Public tool / schema | `hire_contractor` (domain `machinery`, action `hire_contractor`, phase `M/A/E`) at `src/farmbench/tools/registry/machinery.ts:2003-2012`; closed generated schema from `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578-632`, required alternatives `service|operation` and `fieldId|field_id` at `:292-295`. |
| Registration / availability | Single entry; name uniqueness asserted at `src/farmbench/tools/registry.ts:634-644`; `availableToolsForState` hides `hire_contractor` when `externalLaborAllowed(state)` is false (`:726-728`); provider view at `:735-738`, schema export `:801-860`. |
| Economics | `contractorWeekQuote` `contractor-capacity.ts:309-342`; quote floor check `machinery.ts:2346-2362`; ignored overbid `:2363-2373`; reputation factor `contractor-capacity.ts:483-498`. |
| Handler / engine mutation | `hire_contractor.invoke` at `machinery.ts:2012-3050`: service/field/acres validation, `bookContractor` capacity check, state-derived quote, optional `contractor_booking` scheduled item, immediate effect or Night path. |
| Scheduler / Night caller | `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect:731-801` and Night settlement `:1158-1198`; `src/farmbench/engine/tick.ts#runTick:70-104` runs the canonical system order. |
| Persisted state / invariants | `state.scheduled` booking item (`machinery.ts:2404-2437`), `state.ledger` + `state.finance.cashCents`, `state.workOrders`, `state.reputation` via `COUNTERPARTY.contractor`; `assertStateInvariants` at `src/farmbench/engine/state/invariants.ts:104-161`. |
| Observation / alert | `src/farmbench/engine/observe-views.ts:3284-3354` publishes contractor bookings/quotes/score; `src/farmbench/engine/observe-alerts.ts:2210-2213` maps `CONTRACTOR_UNAVAILABLE`/`CONTRACTOR_BOOKING_SETTLED` to `get_contractor_market`. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry:141-196` posts balanced debit `contractor_expense` + credit `cash`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968-998` derives NAV from ledger cash. |

## Findings touching this stage

- **C-02** — see findings-and-fixes.md.
- **C-03** — see findings-and-fixes.md.
- **C-05** — see findings-and-fixes.md.

## Regression expectation (source-derived, not probed)

- Positive: a correctly-formed call with the documented service/specialist, real field/herd, adequate capacity/cash and a valid enabling path is structurally routed to the named handler and mutation in the trace above.
- Negative: the guard paths named in the trace reject with the cited codes before any money or field state moves. Neither outcome was executed in this audit.
