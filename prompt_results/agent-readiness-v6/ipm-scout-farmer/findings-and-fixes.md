# Findings and fixes - IPM scout

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## IPM-01 - Medium - Threshold decision is not re-checked at activation or resume

- **Evidence (SV):** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` is called when a spray work order is created, while `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` re-derives capacity and machine capability only. A queued order can activate after the scouting read expires or pressure falls.
- **Impact:** the agent can bypass the scout-before-spray rule by booking early and activating later, so restraint is not enforced at the moment of application.
- **Fix:** re-run `sprayThresholdBlock` (and the label gate) in `activateOperationWorkOrder` and on resume, refusing with `SCOUT_REQUIRED` when the read is stale.
- **Positive regression:** a stale scouting read blocks activation and names `scout_field`.
- **Negative regression:** a fresh matching read activates normally.

## IPM-02 - Medium - Zone-scoped scouting persists a field-level record

- **Evidence (SV):** `scout_field` accepts `zoneId` (`src/farmbench/tools/registry/field-work.ts:716`), but `src/farmbench/engine/scouting.ts#createScoutingRecord` writes only `fieldId`/`focus`/observation, with no zone. `sprayThresholdBlock` later matches that record against the whole field.
- **Impact:** a zone read can satisfy the spray gate for the whole field, or hide that only one zone was checked.
- **Fix:** add an optional `zoneId` to `ScoutingRecord` and require the spray gate to match the sprayed zone(s).
- **Positive regression:** a zone-1 scout does not clear a zone-2 spray.
- **Negative regression:** a whole-field scout clears all zones.

## F40-02 - Low - Multi-season resistance projector has no live caller

- **Evidence (SV):** `src/farmbench/engine/pests.ts#projectResistanceTrajectory` has no caller outside its definition (grep). Live resistance is `src/farmbench/engine/agronomy.ts#fieldMoaResistance`.
- **Impact:** planning is limited to the current season; the agent cannot see a treadmill forming.
- **Fix:** expose the projection as a read-only field-status row (`projectedResistanceNextSeason`) or delete it.
- **Positive regression:** a field with two same-mode passes shows a higher projected next-season resistance than a rotated field.
- **Negative regression:** a fresh field projects no increase.
