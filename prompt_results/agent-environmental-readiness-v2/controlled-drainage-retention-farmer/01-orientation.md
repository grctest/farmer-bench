# Stage 1 — Orientation

**Question:** Does the field readout expose outlet mode, blocked flag, drainage coefficient and trafficability?

**Verdict: WORKS**, with one observability gap (no explicit retention factor / day-blocked counter). See F4 in `findings-and-fixes.md`.

## Intent from the docs

- `lat.md/land-water.md#Drainage`: tile drainage changes waterlogging, trafficability and blowout risk; `effectiveDrainageCoefficientMmPerDay` "scales the design coefficient for condition, a blocked outlet and the persisted ... asset derate"; `setOutletBlocked` is "the pure seam reached through `manage_water_ops` block/unblock".
- `lat.md/land-water.md#Water operations`: `manage_water_ops` is the single opt-in tool entry that dispatches frost, trough, pivot, drainage and status actions; the block/unblock path reaches `setOutletBlocked`.
- `lat.md/weather.md#Work windows`: `assessWorkWindow` combines smoke, lightning and field trafficability into spray/harvest/outdoor statuses; the `read` action accepts a `fieldId` to supply trafficability.
- `lat.md/crops.md#Soil`: `isTrafficable` gates fieldwork; `soilTrafficabilityReason` explains a blocked field.
- `lat.md/public-api.md#Tool envelopes`: every tool result carries `{state, code, data}` and is committed by the dispatcher guard chain, so a read is a real projection of state, not a side channel.

## What is actually exposed (source-verified)

`src/farmbench/tools/registry/observability.ts`:

- `get_field_status` publishes the raw drainage record verbatim — `drainage: field.drainage === undefined ? null : { ...field.drainage }` (line 634) — which carries `tileInstalled`, `tile` (with the design `drainageCoefficientMmPerDay`), `outletBlocked`, `outletControl`, `outletSetDay`, `tileCondition`, `tileBlowout`, `pondDepthMm` and `trafficabilityGain` (`src/farmbench/engine/tile-drainage.ts#FieldDrainage`, lines 28–67).
- It also publishes the engine-derived `effectiveDrainageMmPerDay` (lines 666–671, via `effectiveDrainageCoefficientMmPerDay`), `tileInstalled`, `tileBlowout`, `tileConditionPct`, `waterwayConditionPct` (lines 661–674) and `trafficabilityReason` (line 639).
- `get_drainage_risk` (lines 2449–2514) publishes `waterFilledPoreSpace`, `pondDepthMm`, `tileInstalled`, `tileBlowout`, `tileConditionPct`, `outletBlocked` (line 2496), `outletControl` (line 2497), `outletSetDay` (line 2498), `effectiveDrainageMmPerDay` (lines 2499–2504), `waterwayConditionPct`, `blowoutProbability`, `sedimentLossKgHa`, `trafficabilityReason` and an `enablingTool`.

`src/farmbench/engine/observe.ts#FieldObservation` carries `trafficable`, `trafficableSourceTick`, `trafficableAsOf`, `trafficabilityReason`, `soilWaterMm`, `waterFilledPoreSpace`, `pondDepthMm`, `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletBlocked`, `outletControl` (lines 1037–1226). `buildObservation` writes the trafficability stamp from the agronomy pass (lines 4439–4440), so the readout is the settled value, not an independent recomputation.

`src/farmbench/tools/registry/water-operations.ts#manage_water_ops status` publishes an `outlets` array of `{fieldId, mode, setDay}` (lines 394–402) plus frost/pivot/trough state.

## Field-work view

`src/farmbench/engine/work-windows.ts#assessWorkWindow` (lines 189–297) and `workWindowGate` (lines 304–329) return a canonical `TRAFFICABILITY` code with `enablingTool: 'install_tile'`, consumed by `src/farmbench/tools/registry-work-orders.ts` (lines 1058–1072). So the agent can both see and act on a closed field.

## What is missing

- No `retentionFactor` or "days since outlet set / days blocked" number is published in any field readout. `outletSetDay` is present, so an agent can derive age, but the published retention curve itself is not exposed (F4).
- `manage_water_ops status` lists an outlet only when `outletControl !== undefined` (line 396), so a field that is **blocked but never set to controlled** is absent from that particular array — though `get_field_status` and `get_drainage_risk` still show `outletBlocked: true`.

## How to fix

Add `retentionFactor`, `daysSinceOutletSet` and (once F1 lands) `daysBlocked` to `get_drainage_risk` and to the `manage_water_ops status` outlet rows, derived through `controlledDrainageRetention` so the readout cannot drift from the physics. Include blocked-only fields in the `outlets` array by filtering on `outletControl !== undefined || outletBlocked === true`.
