# Stage 1 — Orientation

The persona must first see the spray ticket, the weather stop rules, and the drift terms before it can obey them. **It partly can:** weather and field reads exist as separate tools, but the consolidated observation never surfaces weather, wind, rain, stop cutoffs, breach state, or drift exposure, and the stop-rule argument is only an untyped fallback key.

## What works

- Weather is fully seeded and observable. `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts#dailyWeather:103-148`) produces `windMs`, `windDirectionDeg`, `precipMm`, temperature; `fieldWeather(...)` (`:19-35` region, called by `weatherForSprayStop` at `spray-ticket-terms.ts:231-236`) localizes it per field. Forecasts exist (`weather.ts#forecastWeather` / `forecastWeatherWithConfidence`, [[lat.md/weather#Forecasts]]) and the `get_weather_forecast` tool is registered at `src/farmbench/tools/registry/observe.ts:412`. [[lat.md/weather#Daily weather]]
- The spray ticket's precision fields are a closed, documented set: `SPRAY_TICKET_PRECISION_FIELDS = ['mapRef','bufferM','stopRule','rateCardId','readBack']` (`src/farmbench/engine/spray-ticket-terms.ts:34-40`). The live creation path parses them with `extractSprayTicketFields` (`:505-548`) and stores all of them in `effectData` (`registry-work-orders.ts:1151`). [[lat.md/compliance-trade#Documents and label constraints]]
- A consolidated spray work-window read exists: `assessWorkWindow` combines smoke, lightning and trafficability into spray/harvest/outdoor statuses (`src/farmbench/engine/work-windows.ts#assessWorkWindow`), and `workWindowAlerts` is injected into every observation (`observe.ts:961`). [[lat.md/weather#Work windows]]
- Drift geometry is documented and computable: `driftDepositionFactor` (`weather.ts:803-833`) and label buffers (`CROP_PROTECTION_LABELS`, `application-constraints.ts:496-630`) give the agent real physical quantities to reason about if it calls the right tools. [[lat.md/compliance-trade#Application label checks]]

## What is broken or missing for an AI agent

- **F-06 — no weather or spray-stop state in the observation.** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) has no weather/forecast field at all; a repo-wide grep of that file for `weather`/`forecast` returns only the generic `paused_weather` order-alert text (`:896-917`). There is no stop-cutoff view, no `precipMm`/`windKph` readout, no breach counter, no drift-exposure field. The agent must issue separate `get_weather_forecast` / `get_field_status` calls and infer compliance itself.
- **F-06 — `stopRule` is schema-invisible in practice.** `stopRule`/`stop_rule` appear only in the generated fallback key list (`src/farmbench/tools/input-schema-fallbacks.ts:55-56`), merged into `COMMON_TOOL_ARG_KEYS` (`:116`). `toolArgSchema` (`:253-264`) returns `{}` for that key — no nested `windKphMax`/`rainRisk` type — so a native tool caller cannot discover the cutoff shape from the schema. `formatSprayStopRule` (`spray-ticket-terms.ts:110-117`) is itself baselined as unused (`scripts/unused-exports-baseline.json:173`), so nothing prints a human-readable cutoff back to the agent either. [[lat.md/tool-domains#Schema fallbacks]]
- **F-06 — no enabling tool for stops/breaches.** There is no `get_spray_stop_status`, no breach ledger read, and no `enablingTool` on any stop-related result, because no stop result exists. The nearest alerts are `workWindowAlerts` (smoke/lightning/trafficability) and the generic `paused_weather` message "check conditions and call activate_work_order to resume" (`observe.ts:915-916`) — neither names a cutoff or a breach. [[lat.md/tools#Observations]]
- **F-06 — the provider prompt cheat-sheet does not teach spray stops.** `buildDayPrompt`'s core-tool argument cheat-sheet covers work orders, `machine_id`/`operator`, selling and reflection ([[lat.md/providers#Fidelity and perturbation]]), but has no spray-stop or ticket-cutoff example, so a text-only caller has no protocol line telling it that `stopRule` exists or what shape it takes.

## How to fix

1. Add a `sprayStop` block to `Observation` in `src/farmbench/engine/observe.ts#buildObservation` with `windKph`, `precipMm`, each active order's `stopRule` (via `formatSprayStopRule`), `breached` and `reasons`, plus `driftDepositionFactor` to the nearest sensitive neighbour. Populate it from `weatherForSprayStop` once the F-01 wiring lands.
2. Add a typed hand-written schema for the spray work-order tool declaring `stopRule: { windKphMax?: number; rainRisk?: number }` and `readBack`, instead of relying on the untyped fallback key; export a `get_spray_stop_status` read tool with `enablingTool` pointers to the spray work-order creation and `pause_work_order`.
3. Extend the prompt cheat-sheet (`src/farmbench/providers/prompt.ts#buildDayPrompt`) with a stop-cutoff example so a text-only caller can set and read the rule.

## Evidence

`src/farmbench/engine/observe.ts#buildObservation:885-973` (alert assembly, no weather field); `src/farmbench/tools/registry/observe.ts:412`; `src/farmbench/tools/input-schema-fallbacks.ts:55-56,116,253-264`; `src/farmbench/engine/spray-ticket-terms.ts:34-40,110-117,505-548`; `scripts/unused-exports-baseline.json:173`; `docs/reference/scripted-year-baseline.json`. Runtime probe unavailable (environment EIO), see folder README.
