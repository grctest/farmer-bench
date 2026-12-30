# 11 — Observation and the next enabling tool

## Scope

Verify `buildObservation` and `runTick` disclose the service's 8-week quotes, booked share,
remaining crew-days, the booked week and field, the locked cost, the maturity state of the
stand and whether external labour is allowed, and that alerts name the exact gate that
closed with an actionable next tool.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Observation publishes the 8-week combine-harvest quote strip | source-verified, runtime-probed | probe `observationCombineWeek0` (8 rows), `observe-views.ts` `harvestWeeks` | PASS |
| Quotes expose the seeded booked share and remaining capacity | source-verified | `quotes.combineHarvest.weeks[].bookedCrewDays` / `.remainingCapacityPct` / `.availableCrewDays` | PASS |
| Quotes expose `nextWeekWithCapacity` and the peak week | source-verified | `observe-views.ts` `harvestNext` → `nextWeekWithCapacity(harvestWeeks…, 0)`, `peakWeek: PEAK_WEEK.combine_harvest`, `nextAction: 'hire_contractor'` | PASS |
| Booked rows disclose week, field, crew-days, locked cost, rate and stand stage | source-verified | `contractorBookings` rows (`weekIndex`, `fieldId`, `crewDays`, `lockedCostCents`, `standStage`, `enablingTool`, `cancellationPenaltyCents`) | PASS |
| Observation discloses `allowExternalLabor` | source-verified | `observe.ts:6038` `allowExternalLabor: externalLaborAllowed(state)` (typed at `observe.ts:3956`) | PASS |
| Observation discloses the standing score and band | source-verified | `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor` | PASS |
| Alerts name the exact closed gate and the next tool | source-verified | `observe-alerts.ts` (`CONTRACTOR_CROP_NOT_MATURE` → `hire_contractor`/`advance_one_day`; `CONTRACTOR_UNAVAILABLE` → `get_contractor_market`; `contractor:combine:<id>` → `harvest_field` or "wait for maturity" + `cancel_contractor_booking`) | PASS |
| Observation capacity agrees with the booking gate | runtime-probed | probe week 0: observation 100% / 27 crew-days vs `get_machinery_status` 45.45% / 12 | **FAIL — CH-03** |
| Observation per-booking quote uses the current crop year | source-verified | `observe-views.ts:8124` omits `clock.yearIndex` | **FAIL — CH-03** |
| Observation callers that omit a seed fall back to `farmbench` | source-verified | `observe-views.ts:8202` `sprayingSeed = options.seed ?? 'farmbench'`; `runner/play.ts#buildObservation(state)` and `validity/performance.ts` call without a seed | **FAIL — CH-07** |
| Observation names the enabling tool for a non-mature stand | source-verified | `observe-views.ts` `enablingTool = noticeEnablingTool('CONTRACTOR_CROP_NOT_MATURE') ?? null` | PASS |

## End-to-end trace

- **Public tool / action / schema**: `observe` (the observation envelope) / the tool result
  observation; `get_machinery_status`; `get_contractor_market`; `get_shared_market`.
- **Registration and availability predicate**: observation is always produced; the read
  tools are `phase: '*'`.
- **Handler**: `engine/observe.ts#buildObservation` → `engine/observe-views.ts`
  (`buildObservationTail` contractor block) → `engine/observe-alerts.ts`
  (`contractorBookingAlerts`).
- **Engine mutation**: none (read-only).
- **Scheduler / Night caller**: `runTick` re-builds observation for the new phase; Night
  settlement notices feed `observe-alerts.ts`.
- **Persisted state and invariants**: reads `state.scheduled`, `state.reputation`,
  `state.fields`, `state.runConfig`.
- **Observation / alert**: `contractor.quotes.combineHarvest.*`, `contractor.bookings[]`,
  `contractor.contractorScore`, `allowExternalLabor`, `alerts[]`.
- **Ledger / NAV settlement**: not applicable (read-only).
- **Source symbols**: `engine/observe.ts#buildObservation`,
  `engine/observe-views.ts` contractor block,
  `engine/observe-alerts.ts#contractorBookingAlerts`,
  `engine/observe-alerts.ts` `NOTICE_TOOL_BY_CODE` / `noticeEnablingTool`.

## Stage verdict

**Partially functional (source-verified, partially runtime-probed).** The observation
publishes the full eight-week surface, the standing state and the exact enabling tools.
Its capacity arithmetic nevertheless disagrees with the booking gate (NPC share and
immediate-hire markers omitted, per-booking year omitted — `CH-03`), and non-AI callers
fall back to the `farmbench` seed (`CH-07`).

## Findings

- `CH-03` (Medium) — observation capacity ignores NPC arena share, immediate-hire markers
  and the per-booking `yearIndex`.
- `CH-07` (Low) — observation callers that omit a run seed fall back to `farmbench`.
