# Stage 1 — Orientation

Question: does the agent see panel and structure condition before a storm?

## Design intent

`lat.md/tool-catalog.md#Observation and memory` and `lat.md/tools.md#Observations`: compact views expose farm truth without leaking internals; `lat.md/state-model.md#NAV views` folds NAV for snapshots.

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.structures` (`{id, condition, resaleValueCents}`, `:952-956`) and `externalities.environmentalQuality.structureConditionCents` (`:979-986`), assembled at `:1324-1325`. Structure condition is therefore in the agent's compact view.
- `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:324-369`) publishes `energySites` with `capacityKw`, `performanceRatio`, `acres` and `lastSettledConditionFactor`, so an agent can see the panel installation and its last-derated condition.
- `get_field_status` fallback schema accepts `fieldId` (`input-schema-fallbacks.json`, `tools.get_field_status`).
- `repair_structure` is registered (`src/farmbench/tools/registry/machinery-repair.ts:297-364`) with a closed `structureId`/`conditionGain` schema, so recovery is expressible.

## What is broken / missing

- There is no **storm-onset or damage-alert field** in the compact observation tied to structures: `buildObservation` shows current condition but not the delta, `cause`, `stormDamagePct` or `lastStormDamageDay` written by `applyStructureWeatherDamage` (`infrastructure-assets.ts:391-399`). An agent must compare snapshots to infer a storm hit.
- The `weather` block (`observe.ts:904-931`) publishes temperature/solar/wind but no hail intensity or storm-warning flag; the agent sees the storm as an `EVENT_*` notice only after it fires (events are revealed at onset).

## How to fix

- Include `{condition, previousCondition, cause, stormDamagePct, lastStormDamageDay}` per structure in `infrastructure.structures`.
- Add a `weather.stormRisk`/`hailSwath` advisory sourced from `hailSwathIntensity` and the active extreme pack.
