# Stage 2 - Alert source

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (zone-observability.ts:547-...) reads persisted state only:

- work orders with `zoneProgress`: `ZONE_COMPLETE` info alerts with a cause chain (order/operation/field, zone progress, pause note) (558-575);
- field `zones`: `ZONE_STRESS_ALERT` when max(pest, disease, spray damage) >= 0.4, severity `critical` at >= 0.7 else `warn`, with cause chain (stress max, scout age, sensor note) (578-607);
- herds/pens, with `PEN_HEALTH_ALERT` and `WITHDRAWAL_ACTIVE` in the same function (see `lat.md/engine-support.md#Zones and spatial readers`).

Each alert carries `id`, `type`, `severity`, `message`, `causeChain`, optional `requires`, and guidance including `enablingTool` via `zoneAlertGuidance`.

## What is broken or missing

- Cause chains are free-form human strings with no typed references (no field/zone/order id fields), so a UI or agent cannot link them without parsing.
- The stress threshold is a hard-coded 0.4/0.7 pair inside the function, not a published constant, so it is not discoverable from the tool surface.

## Fix

- Add structured `causes: {kind, id}[]` alongside the text chain and export the thresholds as named constants surfaced in the tool output.
