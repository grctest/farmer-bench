# Stage 1 — Orientation

**Verdict: works.** The agent can see the spray ticket's stop rule, field wind/rain against that cutoff, and the breach verdict through observation tools. **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` expects stop rules and drift terms to be visible; `lat.md/tool-catalog.md` expects enabling schemas.

**Current source trace.**
- `tools/registry/observability.ts` spray-stop status (~2530-2584) computes `sprayStopBreach({effectData:{stopRule}, weather: weatherForSprayStop({seed, fieldId, day})})`, and returns `stopRule: formatSprayStopRule(...)`, `breach`, `workWindow.spray` and `sclerotiniaPressure` data. `get_spray_stop_status` and `spray_field` have fallback schema keys. **[committed-artifact]**
- `spray-ticket-terms.ts#weatherForSprayStop` (226-238) derives field-local `windKph = windMs×3.6` and `precipMm` from `fieldWeather(dailyWeather(seed,day), ...)`, the same basis settlement uses (`lat.md/weather.md#Field weather`).
- `sprayTicketDriftMultiplier` is computed from persisted `effectData` completeness at `crop-operations.ts:851-854`.

**Runtime probe.** `sprayStopBreach({effectData:{stopRule:{windKphMax:10}},weather:{windKph:20,precipMm:0}})` → `{breached:true,reasons:['wind']}`; clean weather → `{breached:false}`. **[runtime-probed]**

**What works / gaps.** Orientation data are state/weather-derived. Remaining gap: status does not publish the downwind target, setback distance or wind speed behind the drift geometry, so an agent cannot tell *why* a ticket is risky. **[source-verified]**

**Resolved since prior run.** The prior stage-1 suggestion to "include the active stopRule and a breached preview in status" no longer applies: `observability.ts:2574-2575` now returns both. **[source-verified]**

**Fix (Low).** Add `driftSetbackM`, `windMs` and `downwindTarget` to the spray-stop status data (`tools/registry/observability.ts:2565+`).
