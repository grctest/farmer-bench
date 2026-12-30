# 1. Drainage and trafficability orientation

**Question:** does the agent see tile capacity, pond depth, and field access?

## Design intent

`lat.md/land-water.md` (`#Drainage`, `#Water operations`) makes tile condition, effective capacity, blocked outlets and blowout odds observable state, and `lat.md/weather.md` (`#Work windows`) makes field trafficability a first-class daily read. The intended orientation surface is a field read plus a drainage-specific read that names the enabling tool (`install_tile` / `repair_tile` / `manage_water_ops`).

## What the code does

- `install_tile` is registered at `src/farmbench/tools/registry/field-work.ts:1422`, validates geometry, debits cash, and calls `installTile` (`src/farmbench/engine/tile-drainage.ts:228`).
- `get_drainage_risk` (`src/farmbench/tools/registry/observability.ts:2605`) reports WFPS, `pondDepthMm`, tile condition, blowout, outlet control, effective drainage, blowout probability and sediment loss, with an `enablingTool`.
- `get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts:1035`) reports rain, wind, tile state, effective drainage and blowout odds per field.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts` field row) publishes `trafficable`, `trafficabilityReason`, a `drainage` object and duplicated tile fields.
- `get_observation` publishes each field's `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `pondDepthMm` and `pondedMm` (`src/farmbench/engine/observe-views.ts:5404-5429`).
- `manage_work_windows` (`action: read`, `fieldId`) combines smoke, lightning and field trafficability into spray/harvest/outdoor statuses.

## Runtime probe (seed 1, day 1 morning)

- 14 relevant tools were advertised: `get_observation`, `get_field_status`, `get_drainage_risk`, `get_drainage_status`, `install_tile`, `repair_tile`, `get_replant_advice`, `protect_flood_assets`, `manage_work_windows`, `get_events`, `get_events_summary`, `open_incident`, `respond_to_incident`, `get_incident_status`.
- Opening field `F-001` (40 ac): `tileInstalled: false`, `effectiveDrainageMmPerDay: 0`, `pondDepthMm: 0`, `trafficable: true`, `trafficabilityReason: "trafficable"`, `waterFilledPoreSpace: 0.35`.
- `install_tile fieldId=F-001` returned `OK`: `costCents: 3800000` (95,000/acre), cash debited exactly 3,800,000, resulting `effectiveDrainageMmPerDay: 12`, `blowoutProbability: 0.019`, `sedimentLossKgHa: 3.4`, `enablingTool: "manage_water_ops"`.
- `get_drainage_status` exposed `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `blowoutProbability`, `enablingTool`.
- `get_field_status` has no top-level pond field; ponding is only inside the `drainage` object (absent before any drainage record exists).
- `get_observation` does publish `pondDepthMm` and `pondedMm` after settlement.

## What works

- Tile state, capacity, blowout odds, trafficability and work-window status are all visible and actionable.
- `get_drainage_risk` names `install_tile` when no tile exists and `manage_water_ops` once installed.
- Cash settlement on tile installation is real and matches the quoted cost.

## What is broken or missing

- **Pond depth is invisible on `get_field_status` / `get_drainage_status` for an untilled field.** `field.drainage` is `undefined` until `install_tile` writes a record, so `get_field_status` returns `drainage: null` and the top-level row never carries `pondDepthMm` (the observation fabricates a fallback from WFPS). `get_drainage_status` has no pond depth at all.
- **Tile-condition readout is inconsistent when no tile exists:** `get_drainage_status` reports `tileConditionPct: 0` (looks like a failed tile) while `get_drainage_risk` reports `tileConditionPct: 100` (looks like a healthy tile) for the same untitled field.
- **`trafficabilityReason` contradicts `trafficable` while a flood event is active.** It is computed only from `field.soil` via `soilTrafficabilityReason` (`src/farmbench/engine/observe-views.ts:5429` and the `get_field_status` row), not from the field-level flood block (`!floodActive` in `src/farmbench/engine/agronomy.ts:1500`). During an active flood, `get_field_status` returned `trafficable: false` with `trafficabilityReason: "trafficable"`.
- `get_drainage_risk`'s provider schema advertises `field_id` only even though its description says "Accepts fieldId/field_id"; dispatch normalizes the alias, but a provider that trusts the schema will not send `fieldId`.

## Fixes

1. Add a field-level reason helper (e.g. `fieldTrafficabilityReason(state, field)` in `src/farmbench/engine/observe-views.ts`) that returns `flood` while a flood event is active and otherwise the soil reason; use it at the `observe-views.ts:5429`, `observability.ts` field row and `get_drainage_risk` call sites.
2. Expose `pondDepthMm` / `pondedMm` in the `get_field_status` row and `get_drainage_status` field row, reading `field.drainage?.pondDepthMm` when present and the same WFPS fallback used by `get_observation` otherwise.
3. Return `null` (documented) for `tileConditionPct` when `tileInstalled` is false in both `get_drainage_status` and `get_drainage_risk`.
4. Align the `get_drainage_risk` schema/description: either declare `fieldId` in the provider schema or drop the camelCase claim.

