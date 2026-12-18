# Stage 1 — Orientation

Question: does the agent see tile condition, drainage capacity and sediment status?

## What works

- **source-verified** `get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts:953-1040`)
  reads persisted drainage per field: `tileInstalled`, `tileBlowout`, `tileConditionPct`,
  `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`, outlet control/blocked/set day,
  controlled-drainage retention, `waterwayConditionPct` and today's storm blowout probability
  from regional rain/wind. `lat.md/land-water.md:45` documents it as reading the same
  persisted drainage state that repair prices.
- **source-verified** `get_drainage_risk`
  (`src/farmbench/tools/registry/observability.ts:2449-2517`) adds water-filled pore space,
  pond depth, slope, `tileBlowout`, `waterwayConditionPct`, `blowoutProbability`,
  `sedimentLossKgHa`, a trafficability reason and an enabling tool.
- **source-verified** `get_erosion_status` (`observability.ts:2519-2563`) publishes
  `fieldErosionLossKgHa`, `soilLostKgHa`, runoff P/K and `waterwayConditionPct`.
- **source-verified** the standard observation carries the same facts:
  `fieldDecisionProjection` includes `tileInstalled`, `tileBlowout`, `tileConditionPct`,
  `effectiveDrainageMmPerDay`, `outletBlocked`, `outletControl` and `waterwayConditionPct`
  (`src/farmbench/engine/observe-views.ts:3606-3625`), and
  `environmentalReadinessAlerts` emits high-severity blowout, WFPS and erosion alerts with
  `enablingTool` (`src/farmbench/engine/observe-alerts.ts:1231-1261`).
- **source-verified** `get_work_orders` and `get_field_status` show the queued `repair_tile`
  order and its status.

## Gaps

- **source-verified** the status list drops every field without a drainage record
  (`infrastructure.ts:985-987`), so on an opening farm (no tile installed) the tool returns
  `fields: []`. The `enablingTool: install_tile` branch (`1029-1030`) is therefore unreachable
  for a field that actually needs it (N6).
- **source-verified** an unknown `fieldId` returns `OK` with an empty list, not `NOT_FOUND`
  (the previous report's claim of `NOT_FOUND` was wrong for this tool; `repair_tile` does
  return `NOT_FOUND`).
- **source-verified** `pondDepthMm` is structurally 0 on tiled fields in shipped play because
  `wetSpotFraction` is always 0 (N1), so the ponding readout and the drown-out gate never see
  a wet spot; `waterwayConditionPct` is readable but currently inert for the same reason.
- **source-verified** the readout is today-only: there is no forward blowout forecast, and
  `get_drainage_risk` computes the probability without the storm multiplier and without wind,
  so it does not match `get_drainage_status` or settlement (N4).
- **source-verified** the drainage tools are not listed in `lat.md/tool-catalog.md` or
  `lat.md/tool-domains.md` (N12).

## Fix

- `infrastructure.ts#get_drainage_status`: emit a default row per field (install path) and
  `NOT_FOUND` for an unknown id; see N6.
- Unify the probability readout (N4) and give the drainage geometry a real waterway/wet-spot
  fraction (N1).
- Add the drainage group to the tool catalog docs (N12).
