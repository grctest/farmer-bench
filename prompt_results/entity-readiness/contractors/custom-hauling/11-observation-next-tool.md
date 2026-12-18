# Stage 11 — Observation and the next enabling tool

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Partially functional.** The observation publishes the quotes, booking, recorded-only flag and next tool; hauling-specific alerts are missing and several booking readouts are re-derived inconsistently.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 11.1 | `buildObservation` discloses 8-week quotes for hauling | source-verified | `observe-views.ts#buildObservationTail` `quoteWeeksFor('hauling', …)` (5716–5720) consumed by `contractor.quotes.hauling` (5776–5783) and `observe.ts#Observation.contractor` (3265–3335) |
| 11.2 | It discloses booked share and remaining crew-days | source-verified | Each week carries `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents` (5509–5541) |
| 11.3 | It discloses booked week and field, locked cost and recorded-only | source-verified | `contractor.bookings[]` (5431–5505): `weekIndex`, `fieldId`, `crewDays`, `lockedCostCents`, `ratePerAcre`, `recordedOnly`, `nextEnablingTool`, `cancellationPenaltyCents` |
| 11.4 | It discloses whether external labour is allowed | source-verified | `Observation.allowExternalLabor` (`observe.ts:2724, 4376`) |
| 11.5 | `runTick` is the tick choke point and the observation is a reporting slot | source-verified | `tick.ts#CANONICAL_SYSTEM_ORDER` (26–43) names `observation`; `runTick` (83–120) advances the clock, runs systems in order and checks invariants. The observation payload itself is assembled by the runner per round through `buildObservation` |
| 11.6 | Alerts name the next action for every hauling booking state | source-verified | **Fail**: `contractorBookingAlerts` covers `baling`, `plant`, `drill` (2921–2976) and `tillBookingAlerts` covers `till` (2898–2919); `hauling`/`trucking` get no alert, and `scheduledDeadline` attaches `enablingTool` only for `plant`/`drill` (546–572) (HL-L6) |
| 11.7 | A refusal names the next tool | source-verified | `CONTRACTOR_UNAVAILABLE` notice text names `get_contractor_market` (`hire-contractor.ts:558-579, 726-747`); `NOTICE_TOOL_BY_CODE` maps `CONTRACTOR_UNAVAILABLE`/`FORFEITED`/`SETTLED` to `get_contractor_market` (`observe-alerts.ts:4408-4411`) |
| 11.8 | The settlement notice names the real delivery path | source-verified | `coop-system.ts` (1410–1413, 1446): "deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot" for hauling |
| 11.9 | No hidden state is required to recover | source-verified | Partially: quote, capacity and next tool are published; but the `CAPACITY_SHORTFALL` recovery hint for a haul order points at `hire_contractor` (`scheduler/index.ts:1378-1401`), which cannot recover a haul (HL-H3) |
| 11.10 | Per-booking readouts use the same year, week and aggregate as the gate | source-verified | **Fail**: `observe-views.ts` calls `contractorWeekQuote(seed, service, weekIndex)` without the current `yearIndex` (5458–5462, 5481–5485) so year ≥ 1 reads year 0; `weekIndex` is re-derived from `dueDay` (5435) instead of the persisted `item.weekIndex`; `graphRemaining` passes only that one booking's `quantity` (5463); `bookingsRemainingCapacityPct` is the min over those isolated values (5812–5817); `workforce.ts#crewPoolStatus` (1239–1273) ignores the agent's own bookings entirely (HL-M8) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `get_observation` (observe, phase `*`), `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `get_worker_exposure`. |
| Registration and availability predicate | All `*` or `M/A/E` reads; `hire_contractor` availability as stage 1. |
| Handler | `buildObservation` → `observe-views.ts#buildObservationTail`; `contractorMarketView`. |
| Engine mutation | None (read-only). |
| Scheduler/Night caller | `runTick` drives systems; observation is a reporting pass. |
| Persisted state and invariants | Reads `scheduled`, `reputation`, `notices`. |
| Observation/alert | `contractor.{bookings, quotes, contractorScore, contractorBand, contractorAllocationFactor, bookingsRemainingCapacityPct, npcContractorCapacityPct}`; `allowExternalLabor`. |
| Ledger/NAV settlement | Not applicable. |
| Exact source symbols | `buildObservation`, `buildObservationTail`, `contractorBookingAlerts`, `tillBookingAlerts`, `scheduledDeadline`, `crewPoolStatus`, `recordedOnlyContractorBookingsForState`. |
| Evidence class | source-verified. |

## Detail

The observation is rich: a hauling week strip, a booking row with its recorded-only flag and next tool, the standing factor, and the external-labour policy. An agent can see the 8-week market, the week and field it holds, what it locked, and that it must deliver through `haul_load`/`schedule_delivery`/`sell_spot`.

Three gaps weaken it. First, a live hauling booking produces no alert and its deadline carries no `enablingTool`, so in the alert-first view it is just a payable. Second, the booking row re-prices with `yearIndex` defaulting to 0, derives the week from `dueDay` rather than the persisted `weekIndex`, and computes remaining capacity from one booking in isolation; `crewPoolStatus` ignores bookings altogether. Third, the scheduler's capacity-shortfall hint for a haul order names the one tool that cannot fix it.

## Findings raised

- HL-H3 (High) — capacity-shortfall hint points haul orders at a recorded-only hire.
- HL-M8 (Medium) — inconsistent booking/quote re-derivation across observation and labour status.
- HL-L6 (Low) — no hauling/trucking booking alert or enabling tool on the deadline.
- HL-L7 (Low) — repeated refusals mint suffixed twin notices.
- HL-L8 (Low) — the observation quote type declares 4 of the 9 emitted services (`observe.ts:3289-3328` vs `observe-views.ts:5736-5807`).
