# Findings and fixes - flood waterlogging farmer

Severity-ranked. Counts: Critical 0, High 2, Medium 2, Low 2.

---

## High

### H-1 Field-level replant completion has no production caller
- Evidence: `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:752`) is called only by `replantFieldWorkOrderAlias` (`water-operations.ts:769`), and the alias is not registered as a tool or work-order handler. Grep finds no other caller. The function also selects `state.fields.find((item) => item.cropStand?.stage === 'failed')` rather than the requested field.
- Impact: drowned stands never settle through the intended field-level replant path; only the generic `replant_squeeze` playbook asset effect runs. A future caller could also mutate the wrong field.
- Fix: register the alias (or route the `replant_field` playbook action through `applyReplantFieldCompletion`), and resolve the stand by `fieldId` instead of first-failed.

### H-2 Calibrated major-flood trafficability band is unwired to settlement
- Evidence: `majorFloodTrafficabilityDays` (`src/farmbench/engine/calibrated-weather.ts:473`) is consumed only by `majorFloodDurationTicks` (`calibrated-weather.ts:477`), which is used to set flood event duration in `armCatalogEvent` (`src/farmbench/engine/events.ts:372`). The zero-trafficability days never reach the trafficability gate, yield or profit.
- Impact: a major flood changes event duration but does not actually block fieldwork for the calibrated number of days, so flood resilience is not economically consequential.
- Fix: during an active major flood, feed `majorFloodTrafficabilityDays` into `soilTrafficabilityReason`/work-window gating (and hence crop settlement).

---

## Medium

### M-1 Trafficability ignores pond depth
- Evidence: `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464`) checks only `temperatureC` and available-water/WFPS; `pondDepthMmForField` (`src/farmbench/engine/tile-drainage.ts:275`) is stored separately and never gates work.
- Impact: a ponded field can accept a work order when WFPS is just below threshold.
- Fix: block when `pondDepthMm` exceeds a published threshold, and surface the reason as `ponded` with an enabling tool.

### M-2 Flood magnitude is not tied to ponding or playbook urgency
- Evidence: `EVENT_MAGNITUDES.flood` (`src/farmbench/engine/events-breadth.ts:26`, provisional 0.65-1.25) feeds `eventMagnitude` severity but is not read by pond-depth, drainage or `INCIDENT_PLAYBOOKS.flood` loss-per-day.
- Impact: the physical ponding and the incident urgency can disagree, and the magnitude band is effectively cosmetic for this lens.
- Fix: derive pond depth and the flood playbook loss from the same magnitude/observed depth.

---

## Low

### L-1 Flood incidents must be opened manually
- Evidence: `open_incident` (`src/farmbench/tools/registry/emergency-response.ts:23`) is the only entry point; no ordinary flood path auto-opens an incident.
- Impact: a passive agent never encounters the playbook.
- Fix: auto-open on a ponding threshold with the enabling tool in the notice.

### L-2 Reopening timeline is not published
- Evidence: `tileReopensField` (`src/farmbench/engine/tile-drainage.ts:387`) and `drainageTrafficabilityGain` are not in the default field observation.
- Impact: the agent cannot tell whether a field reopens today without inverting the model.
- Fix: publish both in `get_field_status` and `buildObservation`.
