# Stage 1 — Orientation

Question: does the field readout expose outlet mode, blocked flag, drainage coefficient and trafficability?

## What works

- **source-verified** `get_drainage_status` reads each field's tile condition, effective capacity (`effectiveDrainageCoefficientMmPerDay`), outlet state and storm blowout odds from the persisted drainage record; `get_field_status` shows trafficability and soil water.
- **source-verified** `FieldDrainage` carries `outletControl` (`free|controlled`), `outletSetDay`, `outletBlocked`, `tileInstalled`, `tileCondition`, `tileBlowout` and `assetServiceFactor` - all the state the retention math needs.
- **source-verified** `manage_water_ops` block/unblock routes to `setOutletBlocked`, and a controlled outlet is set through `setDrainageOutlet`, so the agent has real actions.

## Gaps

- The status does not show the current retention fraction or the drainage throttle broken into its factors (condition, blowout, outlet, control, asset service).
- There is no "days blocked" readout, even though retention depends on it.

## Fix

- `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`: publish `retentionFactor`, `daysSinceOutletSet` and the per-factor coefficient breakdown.
