# Stage 1 — Orientation

Agent goal: read `manage_forage status`, field/crop status, weather forecast and `get_profit_levers`, and understand what the forage enterprise can do before acting.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise` says the forage seam is opt-in and "turns standing hay into weather-driven windrows, baled lots with provenance and a home-grown feed budget". `lat.md/crops.md#Forage enterprise` also points to `src/farmbench/engine/observe.ts#buildObservation` for `forageAlerts`. `lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-catalog.md#Info, compliance, and systems` list `get_profit_levers` as a read-only lever catalogue; `lat.md/tools.md#Observations` says that catalogue is also published into observations. `lat.md/weather.md#Forecasts` provides skill-limited outlooks through `forecastWeather`/`get_weather_forecast`.

## What works now (verified seed 1)

- `manage_forage {action:'status'}` returns `OK` with empty windrows/lots, `pendingTests: 0`, `availableKg: 0`, `coverDays: 0`, and a `bands` object publishing all three `FORAGE_CROPS` (target moisture, base quality, yield) and all four `FORAGE_STORAGE` kinds (loss %, cost/kg), plus `labTurnaroundDays: 3` (`src/farmbench/tools/registry-work-order-forage.ts:103-164`; `src/farmbench/engine/forage.ts#FORAGE_CROPS:22`, `#FORAGE_STORAGE:68`). This closes v2 S10b.
- `get_profit_levers` is callable and returns a lever catalogue from `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`; the `forage` lever (`Mow, bale and sell a forage crop`, tool `manage_forage`, requires `a forage stand`) is defined at `src/farmbench/engine/profit-opportunities.ts:46-51`. This closes v2 S10a for the tool surface.
- `get_weather_forecast` is registered and callable in `src/farmbench/tools/registry/observe.ts#observeToolEntries:412`; tool name verified through `listTools()`.
- Forage alerts are merged into `buildObservation` via `forageAlerts(state)` at `src/farmbench/engine/observe.ts#buildObservation:927`.

## What is broken or missing now (current source)

- **S7 residual — the forage lever is not visible on the canonical opening.** The gate at `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:314-319` (called by `#visibleProfitOpportunities:481`) requires a field with a `cropStand` whose `cropId` is a forage id. The seed-1 opening has one bare 40-acre field (`F-001`, no `cropStand`), so `get_profit_levers` does not advertise forage until alfalfa is planted — even though the working mow path happily cuts a bare field (`src/farmbench/engine/forage.ts#standCanBeCut:61-65`).
- **S10b residual — no direct action in `status`.** Status publishes bands and cure advice but no recommended next tool call tailored to state (e.g. "schedule mow" / "bale salvage now"). The agent must infer the work-order-only design from the tool description at `src/farmbench/tools/registry-work-order-forage.ts:37-38`.
- **F2 — owning the right equipment is not discoverable.** `manage_forage status` does not report which owned machine can mow/rake/bale. The seed-1 `starting_fleet` (`src/farmbench/catalog/data/equipment.json:881-942`) owns no `forage_cutter` or baler, yet activation succeeds because the gate checks the whole catalog (see stage 3).

## Exact fixes

- Gate the forage opportunity on a workable condition rather than only a planted stand: `return state.fields.some(f => f.cropStand === undefined || isForageCropId(f.cropStand.cropId) || standCanBeCut(f.cropStand));` in `src/farmbench/engine/profit-opportunities.ts:314-319`, exporting `standCanBeCut` from `src/farmbench/engine/forage.ts:61`.
- Add a `nextActions` array to the status payload at `src/farmbench/tools/registry-work-order-forage.ts:103-164` naming `manage_forage schedule mow_forage`, `manage_forage schedule bale_forage` and `sell_forage` with their prerequisites.
- Publish owned forage-capable machines in status by joining `state.machinery.machines[].equipmentId` against `context.catalog.equipment.machines[].capabilities` (F2).

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#FORAGE_STORAGE`, `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
- `lat.md/tool-catalog.md#Info, compliance, and systems` → `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `src/farmbench/engine/profit-opportunities.ts:46-51`
- `lat.md/tools.md#Observations` → `src/farmbench/engine/observe.ts#buildObservation:927`
