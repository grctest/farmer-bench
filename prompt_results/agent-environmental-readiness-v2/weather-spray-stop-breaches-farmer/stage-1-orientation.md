# Stage 1 — Orientation

**Verdict: Works.** The agent can see the spray ticket's stop rule, field wind/rain against that cutoff, and drift terms through observation tools.

**Design intent.** `lat.md/compliance-trade.md` expects stop rules and drift terms to be visible; `lat.md/tool-catalog.md` expects enabling schemas.

**Source-verified trace (S).**
- `tools/registry/observability.ts:2525-2527` computes `sprayStopBreach({effectData, weather: weatherForSprayStop({seed, fieldId, day})})` for the spray-stop status tool; `get_spray_stop_status` and `spray_field` are keys in `tools/input-schema-fallbacks.json`.
- `spray-ticket-terms.ts#weatherForSprayStop` (`:226-238`) derives field conditions from `fieldWeather(dailyWeather(seed,day), seed, fieldId, day)` and returns wind in kph plus precip mm.
- `weather.ts#fieldWeather` and `#fieldWeatherProfileForField` are the same basis settlement uses (`lat.md/weather.md#Field weather`), so observation and enforcement agree.
- `engine/observe-alerts.ts` and `observe-views.ts` surface spray-related notices; `sprayTicketDriftMultiplier` is calculated from persisted `effectData` completeness in `crop-operations.ts:851-854`.

**Runtime probe (R).** `sprayStopBreach({effectData:{stopRule:{windKphMax:10}},weather:{windKph:20,precipMm:0}})` → `{breached:true, reasons:['wind']}`; clean weather → `{breached:false}`.

**What works / gaps.** All orientation data are available from state/weather, not caller labels. Gap: the stop rule lives in the work order's `effectData`, so an agent must read its queued spray order to know the cutoff before booking completion.

**Fix.** Include the active `stopRule` and a `breached` preview in the spray-stop status tool data (Low: `tools/registry/observability.ts:2525`).
