# Stage 11 — Observation and the next enabling tool

**Stage verdict:** Partial (source-verified). The observation publishes the
contractor market, live baling bookings, recorded-only status, forage
moisture/curing projections and the external-labour flag; the observation
quote strip has capacity-context drift (CB-AUD-03), and no alert names a
curing window (CB-AUD-05).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts` contractor/forage views; `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts`. | source-verified |
| Reachable | Always available for the active state; `allowExternalLabor` is published as a top-level field; quotes are read-only derived. | source-verified |
| Executed | `buildObservation(state, {seed})` builds `contractor`, `forage`, `notices`, `allowExternalLabor`; `domainObservationAlerts(state, seed)` adds baling/till/plant/combine alerts. | source-verified |
| Effective | The observation reads persisted state (`state.scheduled`, `state.reputation`, `forageFor(state)`); it does not recompute authoritative business state or mutate it. | source-verified |
| Observable | See payload table below; `forage.windrows` includes `moisturePct`, `qualityPct`, `daysToBaleWindow`, `rainRiskDays`; `contractor.bookings` includes recorded-only, field/week/cost/penalty. | source-verified |
| Recoverable | The baling alert names `manage_forage`, `get_contractor_market` and `cancel_contractor_booking`; `NOTICE_TOOL_BY_CODE` maps `CONTRACTOR_UNAVAILABLE`/`FORFEITED`/`SETTLED` to `get_contractor_market`; refusals carry specific `enablingTool` data. | source-verified |

## Observation payload (baling-relevant)

| Field | Contents | Source |
|---|---|---|
| `contractor.quotes.baling` | `firstWeek`, `weeks[8]` with `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays`, `peakWeek:24`, `nextAvailableWeek`, `nextAction:'hire_contractor'`, `quotedOnDay` | `observe-views.ts#quoteWeeksFor` |
| `contractor.bookings[]` | `id`, `dueDay`, `dueYearIndex`, `service`, `fieldId`, `weekIndex`, `weekEndIndex`, `crewDays`, `crewDaysByWeek`, `ratePerAcre`, `quotedRatePerAcre`, `lockedCostCents`, `status:'locked'`, `nextEnablingTool`, `recordedOnly`, `cancellationPenaltyCents`, `standingOnSettle`, `standingOnCancel` | `observe-views.ts` contractor block |
| `contractor.contractorScore/Band/AllocationFactor` | persisted reputation and `0.8+score/250` factor | `getCounterpartyReputation`, `reputationBand` |
| `contractor.npcContractorCapacityPct` | shared arena summary | `competitorArenaSummary` |
| `forage.windrows` | curing windrows with `status`, `moisturePct`, `qualityPct`, `rainHits`, `daysToBaleWindow`, `rainRiskDays` | `projectForageWindrows` |
| `allowExternalLabor` | `externalLaborAllowed(state)` | `labour-management.ts` |
| `notices[]` | refusal/settlement/forfeit notices with `enablingTool` | `hire-contractor.ts`, `coop-system.ts` |

## Alerts and next-action text

- `contractorBookingAlerts` (observe-alerts.ts):
  - for a live booking with `productId === 'baling'`:
    `"<id>: bale hire records cost only (<amount>c); curing/moisture risk stays
    with you — use manage_forage to cure and bale the windrow,
    get_contractor_market to rebook, or cancel_contractor_booking to forfeit
    <25%>c (25%) due <day>"`.
  - It is emitted for scheduled bookings only; immediate hires have no live
    row (their response carries `recordedOnly` and `nextEnablingTool`).
- `NOTICE_TOOL_BY_CODE`: `CONTRACTOR_UNAVAILABLE` → `get_contractor_market`,
  `CONTRACTOR_BOOKING_FORFEITED`/`SETTLED` → `get_contractor_market`;
  `CONTRACTOR_CROP_NOT_MATURE` → `advance_one_day`; `CONTRACTOR_UNAVAILABLE`
  data also names `nextAvailableWeek`.
- The `hire_contractor` baling response sets `recordedOnly: true` and
  `nextEnablingTool: 'manage_forage'` (from
  `contractorServiceEnablingTool('baling')`).
- The observation does not name a **curing window** as a next step; it exposes
  the windrows separately for the agent to correlate (CB-AUD-05).

## Observation drift (CB-AUD-03) and next-action drift (CB-AUD-09)

- `observe-views.ts#quoteWeeksFor` computes `bookedCrewDays` only from
  `state.scheduled` and calls `contractorAdjustedRemainingPct` with
  `{bookedCrewDays, contractorScore}`. It omits `npcBookedSharePct` and the
  persisted immediate-hire markers (`hire_contractor_crew:<year>:<week>:<service>`);
  multi-week bookings are counted only in their first week. This can disagree
  with `get_contractor_market` and after an immediate baling hire.
- `quotes.baling.nextAction` is `'hire_contractor'`, while the booking row's
  `nextEnablingTool` (and `contractorServiceEnablingTool`) is `'manage_forage'`.
  The prompt's alert wording ("rebook 9 weeks ahead") also does not match the
  live eight-week horizon.
- The observation type in `observe.ts` declares `quotes?: {...spraying,
  combineHarvest?, till?, drill?}` only; `baling` is emitted at runtime but
  missing from the type.
