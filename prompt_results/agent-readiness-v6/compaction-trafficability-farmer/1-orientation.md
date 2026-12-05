# 59 Stage 1 — Orientation

Gate verdict: **Partial** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_field_status` `*` | observability entries | `observe-views` field rows | none | agronomy writes `field.trafficable` | `soil.{temperatureC,waterMm}`, `field.trafficable`, `field.drainage` | `trafficabilityReason`, work windows | none | `engine/soil.ts#soilTrafficabilityReason:464,#isTrafficable:677`; `engine/agronomy.ts:1348-1362,1452` | source-verified | Partial |
| `get_drainage_risk` `*` | observability | drainage view | none | agronomy-field-weather | tile/outlet/condition | risk + `enablingTool: repair_tile/install_tile` | none | `tools/registry/observability.ts:2344`; `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | source-verified | Pass |
| `get_field_microclimate` `*` | observability | microclimate+window read | none | Night work-window cache | cached smoke/lightning | spray/harvest/outdoor verdicts | none | `tools/registry/observability.ts:2269`; `engine/work-windows.ts#assessWorkWindow` | source-verified | Partial |

Same-gate check: observation `trafficable` = agronomy-persisted `isTrafficable(soil) || tileReopensField(...)`, flood-suppressed — and the scheduler reads that same persisted field (`scheduler/index.ts:628,910`). So orientation≈scheduler for outdoor/harvest. Divergence (finding C59-3): `assessWorkWindow` spray verdict uses `sprayTrafficable` defaulting to **true** unless options are passed; the microclimate/observe reads pass only the positional trafficable, so their spray window can read open while `spray_field` booking (which passes `sprayTrafficable`, `field-work.ts:166-198`) refuses.
Thresholds: frozen <2 °C; saturated at ≥~0.95 available-water/WFPS (`soilTrafficabilityReason`); texture capacities via `fieldCapacityMmForTexture`/`wiltingPointMmForTexture`/`infiltrationCapacityMm`/`hydraulicConductivityMmPerHour` (all exist).
