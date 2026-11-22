# Stage 1 — Orientation

Can the agent see cold-chain risk early? **Only ambient heat and after-the-fact notices.** The weather forecast and event alerts work, but the bulk-tank temperature and cooling capacity are absent from the observation surface, and the only warm-tank alert is built with a neutral dump share so it can never fire for a warm-but-not-yet-failing tank.

## What works

- Weather reads are available: `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:412`) projects `forecastWeather`/`forecastWeatherWithConfidence` (`weather.ts:233,289`), and `get_climate` exposes the active regime and history (`[[lat.md/weather#Climate regimes]]`, `advanced-systems.ts#advancedSystemsToolEntries`).
- Active events are published as alerts by `buildObservation` (`src/farmbench/engine/observe.ts:881-889`): a staged `cooler_failure` event appears with its name ("Bulk tank cooler failure"), severity and expiry. `get_notices` (`tools/registry/observe.ts:387`) paginates retained notices, including the tick's `WARM_TANK`/`COOLER_FAILURE` entries (`[[lat.md/tools#Observations]]`).
- Herd-level reads exist (`get_herd_status`, `get_inventory`) and the herd projection publishes head, health, feed/water reserves and product units (`observe.ts:708-745`).

## What is broken or missing for an AI agent

- **F-03 — tank temperature is not observable.** `HerdObservation` (`observe.ts:193-207`) is a `Pick<HerdState, 'id'|'speciesId'|'head'>` plus feed, health, water, productUnits, weight, lactationDay and breeding. It omits `tankTempC`, `milkFatPct`, `milkProteinPct`, `scc`, `lastMilkDay` and any cooler-capacity/status field. The projection at `:708-745` confirms none is added. The agent cannot see the single state variable that governs dumps.
- **F-03 — the warm-tank alert is dead on arrival.** The dairy alert block (`observe.ts:1997-2018`) calls `tankDumpNotice` with **`dumpShare: 0`** at `:2007`. Because `tankDumpNotice` returns `null` unless `coolerFailure || dumpShare > 0` (`dairy-operations.ts:181`), a warm tank with no same-day `COOLER_FAILURE` notice produces no alert even though `herd.tankTempC > 3`. The guard at `observe.ts:2011` can therefore never be satisfied by temperature alone. [[lat.md/tools#Observations]]
- **No lead warning.** `cooler_failure` is staged by `createEventSystem` (`events.ts:84-140`) from `events.json:113-119` and only surfaces once active; `heat_wave` (`events.json:158-165`) has no consumer at all (`weather.ts:978`, `events-breadth.ts:19`). There is no forecast that a fault is coming, so even a visible alert arrives after the tank has started warming.
- The `tankTempC` argument exposed in fallback schemas (`src/farmbench/tools/input-schema-fallbacks.ts:83`, merged at `:240-247`) is a *caller-supplied thermometer override* for `collect`/`sell` (`registry-livestock.ts:703-706`, `registry-livestock-sales.ts:572-581`), not a read of hidden state. A text agent cannot use it to learn the tank temperature; it can only override the engine's own reading.

## How to fix

1. Add `tankTempC`, `coolerFailure`, `tankCoolingOk`, `lastMilkDay`, `scc` and milk components to `HerdObservation` and populate them in the `observe.ts:708-745` projection.
2. Replace the hardcoded `dumpShare: 0` at `observe.ts:2007` with `tankDumpShare(herd.tankTempC ?? 3)`; raise a `dairy` alert whenever `tankTempC > 4` with `requires: 'manage_livestock'` and an explicit dump/cool action name.
3. Surface an event-stage (`watch`/`warning`) alert for `cooler_failure` using `eventStage` (`events-breadth.ts:59+`), so the agent can pre-commit before the 2-tick fault window.

## Evidence

Source-verified: `observe.ts:193-207,708-745,881-889,1997-2018`; `dairy-operations.ts:76,117-130,171-190`; `tools/registry/observe.ts:387,412`; `input-schema-fallbacks.ts:83,240-247`; `events.json:113-119,158-165`; `events.ts:84-140`; `events-breadth.ts:19,59+`. Runtime observation probe blocked by environment EIO (see folder README).
