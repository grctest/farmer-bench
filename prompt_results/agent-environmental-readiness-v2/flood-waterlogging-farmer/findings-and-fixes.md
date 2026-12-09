# Findings and fixes - flood waterlogging farmer

Severity-ranked. Original counts: Critical 0, High 2, Medium 2, Low 2. Enhanced counts: Critical 0, High 0, Medium 3, Low 2 (H-2 and L-1 invalidated; NEW-01 added; H-1 regraded Medium).

---

## High

### H-1 (High -> Medium) Field-level replant completion has no production caller
- Evidence: `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:752`) is called only by `replantFieldWorkOrderAlias` (`water-operations.ts:769`), and the alias is not registered as a tool or work-order handler. Grep finds no other caller. The function also selects `state.fields.find((item) => item.cropStand?.stage === 'failed')` rather than the requested field.
- Correction: the "wrong field" sub-claim is overstated. `applyReplantFieldCompletion` returns the state unchanged when the first failed stand is not the requested `fieldId` (`water-operations.ts:757-760`), and the alias pre-checks the same condition (`:774-779`); it refuses to act rather than mutating the wrong field. The real defect is that only the first failed stand in field order is ever addressable through this path.
- Correction: `plant_field` with `replant: true` is a live production replant path for a failed stand (`src/farmbench/tools/registry-work-order-planting.ts:757-796`), so drowned stands are not fully stranded; what is dead is the field-level completion helper and the playbook's ability to target a chosen field (`applyPlaybookAssetEffect` also picks the first failed field, `src/farmbench/engine/emergency-response.ts:212-217`).
- Re-verified: `water-operations.ts:752-785`; grep for both symbols returns only these three lines (source-verified).
- Impact (regraded Medium): the advertised per-field replant completion is unreachable, and the `replant_squeeze` playbook can only replant the first failed field; a multi-field flood leaves later failed fields to the generic `plant_field` path.
- Fix: register the alias (or route the `replant_field` playbook action through `applyReplantFieldCompletion`), and resolve the stand by `fieldId` instead of first-failed. Improved fix: pass `fieldId` into `applyPlaybookAssetEffect` so both the alias and `respond_to_incident` replant the requested field, and add a two-failed-fields regression test (requesting the second field must replant the second field and leave the first untouched).

### [INVALIDATED] H-2 Calibrated major-flood trafficability band is unwired to settlement
- Reason: the calibrated band does reach the trafficability gate. `armCatalogEvent` sets the flood event duration from `majorFloodDurationTicks` (`src/farmbench/engine/events.ts:370-373`), and agronomy settlement computes `floodActive` from `isEventActive(state.events, 'flood', ...)` and forces `trafficable = false` while it is active (`src/farmbench/engine/agronomy.ts:1391-1416`), persisting `trafficable` (`:1506`), which the scheduler and work-order tools refuse (`src/farmbench/engine/scheduler/index.ts:893-901`). `floodActive` also feeds the drown kill condition (`agronomy.ts:1858-1860`). The band therefore blocks fieldwork for the calibrated 17.5-day midpoint and is economically consequential. The residual truth is only that `majorFloodTrafficabilityDays` is consumed indirectly through duration, not read by `soilTrafficabilityReason` itself.

---

## Medium

### M-1 Trafficability ignores pond depth
- Evidence: `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464`) checks only `temperatureC` and available-water/WFPS; `pondDepthMmForField` (`src/farmbench/engine/tile-drainage.ts:275`) is stored separately and never gates work.
- Re-verified: `soil.ts:464-474`; work-order gates call it directly (`src/farmbench/tools/registry-work-order-planting.ts:797-806`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:311`) (source-verified). Nuance: pond depth does drive stand drowning (`DROWN_POND_MM = 10`, `src/farmbench/engine/agronomy.ts:252-253`, `:1858-1859`) and is published (`src/farmbench/engine/observe-views.ts:2128-2138`); the gap is specifically the trafficability/work-order gate.
- Impact: a ponded field can accept a work order when WFPS is just below threshold.
- Fix: block when `pondDepthMm` exceeds a published threshold, and surface the reason as `ponded` with an enabling tool.

### M-2 Flood magnitude is not tied to ponding or playbook urgency
- Evidence: `EVENT_MAGNITUDES.flood` (`src/farmbench/engine/events-breadth.ts:26`, provisional 0.65-1.25) feeds `eventMagnitude` severity but is not read by pond-depth, drainage or `INCIDENT_PLAYBOOKS.flood` loss-per-day.
- Re-verified: `events-breadth.ts:26`; `eventMagnitude` consumers are display/summary and generic market/community helpers (`events-breadth.ts:118`, `:146`, `:173`), while flood pond depth comes from runoff/infiltration (`src/farmbench/engine/agronomy-field-weather.ts:376-391`) and `INCIDENT_PLAYBOOKS.flood.lossPerDayCents` is a fixed 22 000 (`src/farmbench/engine/emergency-response.ts:47-50`) (source-verified).
- Impact: the physical ponding and the incident urgency can disagree, and the magnitude band is effectively cosmetic for this lens.
- Fix: derive pond depth and the flood playbook loss from the same magnitude/observed depth.

---

## Low

### [INVALIDATED] L-1 Flood incidents must be opened manually
- Reason: flood incidents are auto-opened by the event engine. When a flood event triggers, `events.ts` maps it to `incidentKind = 'flood'`, calls `openIncident(...)` and appends an `INCIDENT_FLOOD_OPENED` notice pointing at `respond_to_incident` (`src/farmbench/engine/events.ts:1096-1137`). `open_incident` remains available as a manual entry point but is not the only one.

### L-2 Reopening timeline is not published
- Evidence: `tileReopensField` (`src/farmbench/engine/tile-drainage.ts:387`) and `drainageTrafficabilityGain` are not in the default field observation.
- Re-verified: `tileReopensField` is only consumed by agronomy settlement (`src/farmbench/engine/agronomy.ts:1405-1411`); `get_field_status` publishes pond depth, effective drainage and `trafficabilityReason` but no reopen verdict or gain (`src/farmbench/tools/registry/observability.ts:2442-2473`) (source-verified).
- Impact: the agent cannot tell whether a field reopens today without inverting the model.
- Fix: publish both in `get_field_status` and `buildObservation`.

---

## New findings (enhancement pass)

### NEW-01 (Low) Flood incident carries two conflicting deadlines
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts:1120` stores `deadlineTick: event.expiresAtTick` (17.5 days for flood); `src/farmbench/engine/emergency-response.ts:579-601` ignores it and escalates/posts losses from `openedDay + INCIDENT_PLAYBOOKS.flood.deadlineDays` (2 days); `respond_to_incident` reports `deadlineDay: clock.day + profile.deadlineDays` (`:511`, `:521`).
- Why: the persisted `deadlineTick` is never read, so the agent is told a 2-day deadline while the flood event runs 17.5 days. The two authorities can disagree after a refactor of either side.
- Fix: choose one deadline authority - either read `deadlineTick` when present in `advanceIncidentsNight`/`incidentAlerts`, or stop persisting it and document that the playbook deadline governs.
- Positive regression scenario: after the fix, `get_incident_status` and the escalation loss agree on the same deadline for an auto-opened flood.
- Negative regression scenario: a manually opened incident without `deadlineTick` still escalates on the playbook deadline.

---

## Enhancement pass summary

- Confirmed: M-1, M-2, L-2 (3)
- Corrected: H-1 (severity High -> Medium; wrong-field and impact claims corrected) (1)
- Invalidated: H-2, L-1 (2)
- New: NEW-01 (Low) (1)

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H-1 | Medium | DUPLICATE `prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer#F20-6` | Same dead replant alias: `replantFieldWorkOrderAlias` remains the only caller of `applyReplantFieldCompletion` (`water-operations.ts:752,769,780`); first-failed targeting is also noted in `hail-swath-farmer/05-response.md`. |
| M-1 | Medium | OPEN | `soilTrafficabilityReason` (`soil.ts:464-474`) still reads only temperature and water/WFPS, never `pondDepthMm`; no register fix covers it. |
| M-2 | Medium | OPEN | `EVENT_MAGNITUDES.flood` (`events-breadth.ts:15`) is still not read by pond depth (`agronomy-field-weather.ts:376-391`) or `INCIDENT_PLAYBOOKS.flood.lossPerDayCents` (`emergency-response.ts:47-50`); no register fix. |
| L-2 | Low | OPEN | `get_field_status` publishes `trafficabilityReason` (`observability.ts:2470`) but not `tileReopensField` or `drainageTrafficabilityGain`; no register fix. |
| NEW-01 | Low | OPEN | `deadlineTick` is persisted (`events.ts:1129`) and echoed (`emergency-response.ts:521`) while escalation uses `profile.deadlineDays` (`:585-601`); no register fix. |
<!-- closure-pass:end -->
