# Stage 1 — Orientation

> Does `get_field_status` expose current compaction, soil moisture and trafficability before an operation is committed?

## What the docs promise

- `lat.md/crops.md#Soil` — "One soil model tracks water, temperature, nutrients, pH, and compaction per field"; `soilTrafficabilityReason` explains a blocked field.
- `lat.md/weather.md#Daily weather` — rain/thaw make soil trafficable or not; `isTrafficable` gates fieldwork.
- `lat.md/tools.md#Observations` — `get_field_status` reads are phase `'*'`, so an agent can ground itself before acting.
- `lat.md/tool-catalog.md#Observation and memory` — `get_field_status` (order 1.5) and `get_observation` (order 0) are the grounding reads.

## What the probe shows (seed 1, day 1)

`get_field_status({fieldId: 'F-001'})` returns (probe `orientation.opening.status`):

| Field | Value |
|---|---|
| `trafficable` | `true` |
| `trafficabilityReason` | `trafficable` |
| `waterFilledPoreSpace` | `0.35` |
| `soilWaterMm` | `140` |
| `soilTempC` | `10` |
| `compaction` | `0` |
| `zoneCount` | `2` |
| `compactionProjection` | absent |
| `deepCompaction` | absent |
| `rootingDepthCm` | absent |

After a persisted compaction state is set (probe `orientation.afterCompactionSet`):

- `get_field_status` → `compaction: 0.42`, still no `compactionProjection`, no `deepCompaction`, no `rootingDepthCm`.
- `get_observation` field record → `compaction: 0.42`, `compactionProjection: { compaction: 0.42, band: 'moderate', yieldFactor: 0.75, basis: 'persisted-state', settlementInput: true, enablingTool: 'get_soil_report' }`, `deepCompaction: 0.5`, `rootingDepthCm: 90`.

The observation projects `compactionProjection` / `deepCompaction` / `rootingDepthCm` from `projectFieldBlocks` in `src/farmbench/engine/observe-views.ts` only when `field.compaction !== undefined` (i.e. after a pass has written it). The opening state has no compaction record, so both reads show a flat `0` and no band/yield readout until an operation has happened — which is also when a read would matter most for planning the *next* pass.

## The soil read tools

The `compactionProjection.enablingTool` and `DEEP_COMPACTION_ENABLING_TOOL` are both `get_soil_report`, and the alert text says "review with get_soil_report".

- `get_soil_report({ fieldId: 'F-001' })` → `VALIDATION_ERROR` ("must NOT have additional properties") — the provider schema narrows the read tool to no entity arguments because the description does not name a field id.
- `get_soil_report({})` → `OK` with keys `fieldId, status, soilClass, soilClassYieldMultiplier, soilClassCeilingProvenance, lime, coarseEstimate, limitation, tests`; **no compaction, deep compaction or rooting data**.
- `get_soil_status({ fieldId: 'F-001' })` is an alias of the same handler and accepts `fieldId` (`OK`), but returns the same soil-test payload with no compaction data.

So the "enabling tool" named by the compaction projection cannot actually be used to inspect compaction — an agent following the hint either hits a validation error (with `fieldId`) or reads a report that has no compaction field at all.

## What works

- `get_field_status` publishes numeric `compaction`, `waterFilledPoreSpace`, `soilWaterMm`, `soilTempC`, `trafficable` and `trafficabilityReason` for every field on any phase.
- `get_observation` publishes `compactionProjection` (band, yieldFactor, last-tillage fields), `deepCompaction` and `rootingDepthCm` once a compaction record exists, with the `persisted-state` basis.
- Trafficability thresholds are disclosed on the observation (`trafficabilityMaxWaterFraction: 0.85`, `trafficabilityMaxWfps: 0.75`).

## What is broken / missing for an agent

1. `get_field_status` does not disclose `compactionProjection`, `deepCompaction` or `rootingDepthCm`; an agent must call the larger `get_observation` payload to learn its yield drag and subsoil state.
2. `get_soil_report` — the tool every compaction alert points at — rejects `fieldId` and carries no compaction fields.
3. At the opening state `compactionProjection` is absent until a pass writes compaction, so the orientation read cannot show "this field is clean" in the same structured form as "this field is compacted".

## Evidence

- `runtime-probed`: `probes/probe-wet-traffic-compaction.seed1.out` → `orientation`.
- `source-verified`: `src/farmbench/tools/registry/observability.ts` (`get_field_status`), `src/farmbench/engine/observe-views.ts` (`projectFieldBlocks`), `src/farmbench/tools/registry/observe.ts` (`get_soil_report`), `src/farmbench/engine/observe.ts` (`FieldObservation.compactionProjection` type).
- `lat.md` anchors: `crops.md#Soil`, `weather.md#Daily weather`, `tools.md#Observations`, `tool-catalog.md#Observation and memory`.
