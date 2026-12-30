# 01 Orientation

Public tools: `get_field_status` (`*`), `get_drainage_risk` (`*`), `get_field_microclimate` (`*`).

## Evidence matrix

| Gate | Public tool / action | Registration & availability | Handler → engine read | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (observe, order 1.5, `phase:'*'`) | one registration; `availableToolsForState` admits it in every phase; provider schema (`cursor`, `limit`, `field_ids`, `include_zones`) | `observability.ts` `getFieldStatus` | none (read-only) | reads `field.soil`, `field.drainage`, `field.compaction` | publishes `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `soil.texture`, `compaction`, `tileInstalled`, `tileBlowout`, `effectiveDrainageMmPerDay` | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Exposed | `get_drainage_risk` (observe, order 1.91, `readOnly:true`) | one registration; `phase:'*'` | `observability.ts` `getDrainageRisk` | none | reads `field.drainage`, `field.soil` | WFPS, `pondDepthMm`, tile condition/blowout, `outletBlocked`, `outletControl`, `effectiveDrainageMmPerDay`, `blowoutProbability`, `sedimentLossKgHa`, `trafficabilityReason`, `enablingTool` | none | `src/farmbench/tools/registry/observability.ts#getDrainageRisk` | source-verified |
| Exposed | `get_field_microclimate` (observe, order 1.9, `readOnly:true`) | one registration; `phase:'*'` | `observability.ts` `getFieldMicroclimate` | none | reads resolved microclimate `fieldWeatherProfileForField` | local vs regional weather, `workWindow.spray`, `workWindow.outdoor` | none | `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate` | source-verified |
| Reachable | observation path | opening state has fields, so no hidden prerequisite | — | — | — | — | — | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | read handlers | pure reads, no mutation | — | — | none | — | — | `getFieldStatus.invoke` | source-verified |
| Effective | trafficability truth | computed in `agronomy.ts` from `isTrafficable(soil) \|\| tileReopensField(...)` and `!floodActive` | `createAgronomySystem` (agronomy tick) | `field.trafficable` written every agronomy tick |  | published in `FieldObservation.trafficable` | — | `src/farmbench/engine/agronomy.ts` (trafficability block) | source-verified |
| Observable & recoverable | all three reads | read tools return `enablingTool` pointers (`install_tile`, `repair_tile`, `manage_water_ops`, `set_field_microclimate`) | — | — | — | `get_field_status` also returns `drainage` object and `fieldWaterBudget` | — | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled & durable | n/a (read-only) | — | — | — | `assertDrainageState` validates bounds at phase boundary | — | — | `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState` | source-verified |
| Repeatable | n/a (read-only) | — | — | — | — | — | — | — | source-verified |

## Trace

- **Observation and scheduler share the persisted gate.** `agronomy.ts` writes `field.trafficable = !floodActive && (isTrafficable(soil) || tileReopensField(...))`. The scheduler reads the *persisted* `field.trafficable` (see `scheduler/index.ts` at the `!field.trafficable` branches) and `workWindowGateForDispatch` uses `field.trafficable`, not a re-derived soil check. The observation publishes `field.trafficable` plus the published ceilings (`trafficabilityMaxWfps`, `trafficabilityMaxWaterFraction`) from `observe.ts#buildObservation`.
- **Gate definition.** `soilTrafficabilityReason` returns `'frozen'` when `temperatureC < 2`, `'saturated'` when plant-available water fraction ≥ `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.85) or live WFPS ≥ `TRAFFICABILITY_MAX_WFPS` (0.75), else `'trafficable'`. `isTrafficable` is exactly `soilTrafficabilityReason(soil) === 'trafficable'`.
- **Drainage-assist reopens the field.** `tileReopensField` allows a field whose excess water above the 0.95 plant-available threshold fits within one design-coefficient day (capped by the persisted/derived trafficability gain). Frozen ground never reopens.
- **Texture-based capacities are live.** `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `infiltrationCapacityMm` (2× hydraulic conductivity) and `hydraulicConductivityMmPerHour` drive `updateSoilWithFlux`, which is the sole writer of tile drainage into soil water.

## Defects observed at this stage

- **CT-05 (Low).** `get_field_status` publishes `trafficable` from the tile-adjusted `field.trafficable` but `trafficabilityReason` from raw `soilTrafficabilityReason(field.soil)`, so a tile-reopened field reads `trafficable:true` with `trafficabilityReason:'saturated'`. The same split appears in `get_drainage_risk`.
- **CT-06 (Low).** `get_field_microclimate` returns only `workWindow.spray` and `workWindow.outdoor`; the `harvest` window is omitted from the read even though the harvest gate consults it.

## Status

- Evidence class: `source-verified` for the technical trace; no `runtime-probed` claim.
- Outcome: **partial** — orientation is live and informative, but the reason string can contradict the boolean after tile installation.
