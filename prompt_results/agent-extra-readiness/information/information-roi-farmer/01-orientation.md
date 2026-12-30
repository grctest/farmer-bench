# 01 — Orientation: does the status view expose purchasable information before spend?

**Question.** Before an agent spends anything, does the default status view surface the information tools, their costs and their enabling actions?

**Stage verdict: PARTIAL / BROKEN for the default status view.** The tools are registered and callable in every phase, and `get_value_of_information` / `get_info_network` expose the full catalogue, but the default `get_observation` output hides the information economy until after the first purchase, and the advertised opportunity list and profit levers omit sensor, scouting and trial purchases.

## What works (evidence class: runtime-probed, seed 1)

- All ten information-surface tools (`buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`, `get_value_of_information`, `get_sensors`, `get_subscriptions`, `get_scouting_history`, `get_trial_results`) are present in `availableToolsForState` in all four phases (`morning`, `afternoon`, `evening`, `night`).
  - Probe: `probes/probe-01-orientation-exposures.seed1.out` → `orientation.infoToolsExposedByPhase` (all `true`).
  - Source: `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`.
- `get_observation` publishes `catalogues.sensors` with the five purchasable device ids, `costCents`, `installOwnerHours`, `coverageAcres`, `lifetimeDays` and `noiseMultiplier` (`src/farmbench/engine/observe.ts#buildObservation`, sensor catalogue block at `observe.ts:513`).
  - Probe: `probe-01` → `orientation.sensorCatalogueCount: 5`, `sensorCatalogueFirst.costCents: 18000`.
- `get_value_of_information` is callable on day 1 and returns per-row pricing with enabling tools:
  - `pricing.sensors[0] = { id: rain_gauge, costCents: 18000, ownerHours: 1, enablingTool: "buy_sensor" }`
  - `pricing.scouting[0] = { fieldId: F-001, costCentsPerVisit: 2500, ownerHoursPerVisit: 0.75, enablingTool: "scout_field_visit" }`
  - Probe: `probe-01` → `valueOfInformation`.
  - Source: `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (`get_value_of_information` invoke).
- `get_info_network` is a free `'*'-phase read` that returns `informationNetworkSnapshot(state)` including the full catalogue (`src/farmbench/tools/registry/observe.ts#observeToolEntries` at order 60; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot`).

## What is broken or missing (evidence class: runtime-probed, seed 1 + source-verified)

1. **The default `get_observation` has no `info` slice until some purchase creates the information-network seam.**
   - `src/farmbench/engine/observe.ts#buildObservation` computes `const infoNetwork = state.extendedSystems?.infoNetwork;` (line 5630) and only builds `infoView` when that is defined (`const infoView = infoNetwork === undefined ? undefined : ...`, line 5632), then spreads it conditionally (`...(infoView === undefined ? {} : { info: infoView })`).
   - At `createRun({ seed: '1' })` the seam is not yet materialised (`state.extendedSystems.infoNetwork` is undefined), so the first `get_observation` returns `orientation.observationInfoSlicePresent: false`, `infoKeys: []` (probe-01, probe-04).
   - Consequence: a fresh agent sees no `availableSubscriptions`, no `adviceSources`, no `sensorCoverage`, no `noiseMultiplier`. It has to know to call `get_value_of_information` or `get_info_network` (or just try a purchase) to discover the subscription catalogue and costs.
   - After `buy_sensor` the slice appears: probe-04 `afterSensor.infoPresent: true` with the full key list (`availableSubscriptions` length 4, `adviceSources` length 8).

2. **The sensor catalogue row has no `enablingTool: buy_sensor`, and the catalogue-level enabling hint names the wrong tool.**
   - `src/farmbench/engine/observe.ts#buildObservation` catalogue block: the sensor rows (lines 513–525) carry id/name/kind/cost/hours/coverage/lifetime/noise/description only.
   - The catalogue-level `enablingTool` field in that same object literal is `'release_beneficials'` (line 502), which is the beneficials catalogue's enabling tool, not a sensor tool.
   - Probe-01: `sensorCatalogueEnablingTool: "release_beneficials"`, `sensorCatalogueFirst` has no `enablingTool`.
   - Contrast: `get_value_of_information` does label each sensor row with `enablingTool: 'buy_sensor'` (`info-value.ts#infoValueToolEntries`).

3. **The `opportunities` list never advertises sensor, scouting or strip-trial purchases, and the one information opportunity is gated behind the missing seam.**
   - The only information-related entry in `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` is `paid_weather_service` (`id: 'paid_weather_service'`, `tool: 'subscribe'`, lines 398–403) with `requires: 'cash and an information-network seam'`.
   - Probe-01 at day 1: `opportunitiesMentioningInfo: []`. Probe-04 after `buy_sensor`: `opportunityInfoTools` shows exactly one row: `{ id: paid_weather_service, tool: subscribe, enablingTool: subscribe, requires: "cash and an information-network seam" }`.
   - There is no opportunity row for `buy_sensor`, `scout_field_visit` or `run_strip_trial`, so the "opportunity" surface never points at the paid information actions.

4. **`get_profit_levers` returns 42 levers with zero information levers.**
   - Probe-04: `profitLevers.count: 42`, `infoLevers: []`.
   - `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` only maps `visibleValidatedProfitOpportunities(state)`, which is the same list; because `paid_weather_service` is gated on the seam and there are no sensor/scouting/trial levers, the lever surface omits the whole information economy.

5. **`get_value_of_information` omits trial pricing before any trial exists.**
   - Probe-01: `pricingHasSensors: 5`, `pricingHasSubscriptions: 4`, `pricingHasScouting: 1`, but `pricingTrialFirst: null` (`pricing.trials` is built from `info.stripTrials`, not from the strip-trial catalogue constants).
   - Source: `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (`trials: (info.stripTrials ?? []).map(...)`).
   - An agent cannot see the 5,000¢ + 40¢/ac/replicate trial price before spending on a trial; it has to read `run_strip_trial`'s description.

## How to fix

- `src/farmbench/engine/observe.ts#buildObservation`: make the `info` slice unconditional (always emit the subscription/advice catalogue, `availableSubscriptions`, `adviceSources`, and sensor coverage counts, even when no seam exists yet), or materialise an empty `infoNetwork` in `createRun` so `infoNetwork !== undefined` at day 1.
- `src/farmbench/engine/observe.ts#buildObservation` catalogue block (line 502, 513): give the sensor catalogue its own `enablingTool: 'buy_sensor'` instead of reusing the beneficials literal. Do not repurpose the shared field; either add `sensorsEnablingTool: 'buy_sensor'` or move the `enablingTool` into each catalogue section.
- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`: add `buy_sensor`, `scout_field_visit` and `run_strip_trial` levers whose availability is state-derived (no paid sensor yet; no scouting record; no trial), rather than gating everything on the information-network seam.
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`: emit `pricing.trials` from the strip-trial catalogue constants (`STRIP_TRIAL_BASE_FEE_CENTS`, `STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE`) and current fields so the trial offer is priced before the first purchase. Same for `pricing.forecast` (currently only `{ enablingTool: 'submit_forecast' }`, no price).
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`: stop registering the alias names `list_sensors`, `get_strip_trials`, `set_marketing_plan` (they duplicate `get_sensors`, `get_trial_results`, `record_marketing_plan`); they add a second surface without adding a capability.
