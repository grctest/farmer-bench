# Stage 1 — Orientation

The agent needs to see panel/structure condition, recent storm history, and the extreme outlook before deciding what to protect. The read surface is healthy for fields and forecasts, but **no tool exposes structure condition or storm damage**. The agent can read that a field is wet or that an event alert fired; it cannot read a damaged panel, a structure id with a low condition, or the calibrated extreme pack.

## What works

- `get_field_status` is a live phase-agnostic read (`src/farmbench/tools/registry/observability.ts:91-208`) returning field `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, soil texture/nutrients, `gddAccrued`, crop `id`/`stage`, zones, prescriptions, sensor scope. `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) is the matching compact view. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/crops#Soil]]
- `get_enterprise_status` is a live read-only tool (`src/farmbench/tools/registry/diversification.ts:204-238`) returning the diversified seam (`events`, `energySites`, `digesters`), `energyEconomics` with payback and `navDeltaCentsPerAcre`, `decommissionLiabilityCents`, and the offering catalogue. An agent that just converted a field can see its `EnergySite` and infer the structure id (`ENERGY-*`). [[lat.md/enterprise-economics#Diversified enterprises]]
- `get_weather_forecast` / `get_climate` are live reads of forecast intervals and climate regime/history (`src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/registry/advanced-systems.ts`; [[lat.md/weather#Forecasts]], [[lat.md/weather#Climate regimes]]).
- `buildObservation` publishes active events as generic alerts (`src/farmbench/engine/observe.ts:881-892`) — an agent sees `Structure fire (high)` / `Hailstorm (medium)` when such an event is registered.

## What is broken or missing for an AI agent

- **No structure/panel condition read anywhere.** `get_field_status` has no structure fields; `get_enterprise_status` returns `diversified` and economics but **not `state.structures`**, so its `condition` is invisible. `buildObservation` only reports `protectedView.structureCount` for *protected* structures (`observe.ts:1174-1183`), not the general structure list. The only place an agent sees a structure condition is the *response* to `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts:350-354`) — i.e. after it has already guessed a `structureId`.
- **No storm/hail/impact readout on a field.** `FieldObservation` (`observe.ts:173-190`) has soil water/temp, GDD, crop stage, tillage, compaction, nitrate, residue, amendment/intercrop fields — nothing for `rainMmLast48h`, hail intensity, swath hit, or damage to panels.
- **Generic event alerts carry no actionable data.** The `event` alert (`observe.ts:885-892`) has `id`, `kind`, `message: event.name`, `severity`, `expiresAtTick`. It has no `structureId`, no new condition value, and no `enablingTool`, so an agent cannot tell which asset was hit or that `repair_structure` is the remedy. [[lat.md/tools#Observations]]
- **No extreme-pack visibility.** `CALIBRATED_EXTREMES` / `extremeEnabled` are not read by any tool or run-config field (see [stage-2-extreme-signal.md](stage-2-extreme-signal.md)), so there is nothing for `get_climate` or an observation to surface.
- Fallback schemas are fine for calling tools (`input-schema-fallbacks.json` exposes `fieldId`/`technology` for `convert_field_to_energy` and `structureId`/`conditionGain` for `repair_structure`; [[lat.md/tool-domains#Schema fallbacks]]); the missing piece is a read path that tells the agent *when* to call them.

## How to fix

- Add a `get_structure_status` read tool (or extend `get_enterprise_status`) that returns `state.structures` entries `{id, name, capacity, capacityUnit, condition, resaleValueCents}` plus linked `energySites`/`fieldId`, and register it in `src/farmbench/tools/registry/diversification.ts` or `registry/observability.ts`.
- Add `stormDamagePct`, `hailSwathIntensity`, `rainMmLast48h`, and `structureCondition` to `FieldObservation` (`observe.ts:173-190`) and populate them in `buildObservation` from the energy/site and weather seams once F-01/F-02 land.
- Give event alerts an `enablingTool` and affected-asset ids: extend the `event` alert mapper (`observe.ts:885-892`) so a structure-damaging event names the target structure and `repair_structure`.

## Evidence

Source-verified: `observability.ts:91-208`; `diversification.ts:204-238`; `observe.ts:173-190,881-892,1174-1183`; `machinery-repair.ts:350-354`; `input-schema-fallbacks.json` (`convert_field_to_energy`, `repair_structure`). Runtime dispatcher probe unavailable (environment EIO), see folder README.
