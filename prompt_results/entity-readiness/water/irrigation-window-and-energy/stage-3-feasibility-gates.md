# Stage 3 — Feasibility gates

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

Every published rejection code is produced by one shared order-time gate and is specific, non-destructive, and carries an actionable next tool (or an explicit remedy list).

## Evidence matrix

| Code | Source symbol / line | Non-destructive / next tool | Result |
|---|---|---|---|
| `NO_WATER_RIGHT` | `#checkIrrigationFeasibility` 749–762 via `#ensureFieldWater` | no state mutation; `buy_water_right` (via `WATER_REJECTION_SENTENCES` + `waterRejectionEnablingTool`) | Pass |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | 797–808 (`input.acres > right.acres`) | data names permitted/requested acres; `buy_water_right` | Pass |
| `WATER_RIGHT_EXCEEDED` | 809–823 (`input.mm > remainingRightMm`) | data names remaining/requested mm; `buy_water_right` | Pass |
| `WELL_CAPACITY_EXCEEDED` | 824–849 | `suggestedMm`, `remedies: [reduce_mm, split_across_days, end_drought]`, `enablingTool: irrigate_field` | Pass |
| `PIPE_BURST_ACTIVE` | 731–748 via `#applyBurstFromField` (1190–1204) | `enablingTool: repair_burst_pipe`, `burstUntilDay` | Pass |
| `SOIL_SATURATED` | 764–779 | data reports `waterMm`/`fieldCapacityMm` | Pass |
| `BELOW_WILTING_POINT` | 780–796 | data reports `waterMm`/`wiltingPointMm`; only on a bare field | Pass |
| Shared order-time gate for all irrigation tools | `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (26–136), called by `irrigate_field` (`field-work.ts:482–487`) and the sensor/expansion paths | source-verified | Pass |
| Failed well/pump asset gate | `assertIrrigationOrderGates:40–60` → `IRRIGATION_ASSET_FAILED`, `repair_infrastructure_asset` | source-verified | Pass |

## Complete trace

- **Exposed:** the gate is a helper, not a tool; it is invoked from the `irrigate_field` handler and from any work-order path that produces an `irrigate_field` effect (`automation.ts:699`, sensor `schedule_irrigation`, `schedule_fertigation`). It returns the original `ToolInvocationResult` unchanged on success (`code` OK/QUEUED only).
- **Reachable:** `#checkIrrigationFeasibility` receives `droughtSeverity: droughtSeverityForState(state)` and `parcelFeatures` from catalog parcels (`field-work-irrigation-gates.ts:61–75`), so the gate sees real drought and real parcel tenure. `acres` is bounded to the field (`field.acres`) before the gate.
- **Executed:** validation order is depth/acres → burst stamp → right resolution → soil saturation → wilting point → right acreage → annual volume → daily capacity. Depth non-finite/≤0 and acres off-field `throw RangeError` (not a silent pass). The 1 mm probe used by `fieldDecisionProjection` (observe-alerts.ts:3821–3832) executes the same helper.
- **Effective:** on success the handler commits `feasibility.water` (which may include the lazily created provisional right/well) to state (`assertIrrigationOrderGates:129`); on refusal it returns `state` unchanged. `#applyIrrigateCompletion` re-reads the same burst gate and re-clamps volume/capacity at settlement (water-rights.ts:1745, 1814–1817).
- **Observable and recoverable:** `WATER_REJECTION_SENTENCES` (observe-alerts.ts:3313–3330) maps all eight codes (including `WATER_RIGHT_EXPIRED`) to sentences and `waterRejectionEnablingTool` (3333–3345) to `buy_water_right`/`repair_burst_pipe`/`irrigate_field`/`manage_water_ops`. Rejections are non-destructive.
- **Settled and durable:** the gate itself posts nothing; settlement posts once at completion. `#assertWater` keeps `usedMl ≤ annualLimitMl` and positive well capacity.
- **Repeatable and economical:** repeated probes are pure apart from the lazily created right/well (idempotent by id); guard paths fail safely and suggest cheaper/smaller passes rather than minting water.

Finding raised at this stage: none. The free provisional right (WATER-A) is an acquisition-stage issue, not a missing gate; the gate correctly refuses when no right can be resolved.
