# Stage 1 — Orientation (drought-heat at bloom)

**Intent.** Before committing hives the agent must see climate regime, drought state and heat forecasts (`lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`).

**Source-verified chain [S].** `get_apiary_quality` (`foundation.ts#apiaryQuality:609-663`) is registered and reports grade, health, population, `miteLevel`, `winterRisk`, `forageDearthTicks`, `placement`. `get_field_status` is a registered tool; observation carries regime/climate/heat-dome and drought-forage views (`observe.ts:1905-1939`, `observe-alerts.ts:1041-1051`) with `enablingTool` hints. `workWindowForDay` is auto-enabled by the climate system (`weather.ts:1081`).

**Runtime probe [R].** Seed 1 year 1 draws `neutral` with the shipped catalog, `drought` via the no-catalog fallback (`weather.ts:856`) — the regime the agent sees depends on catalog availability (F34-03).

**Findings.**
- **Medium (F34-06) [S]** — `get_apiary_quality` omits drought severity, smoke taint, siting hazard and varroa season that `ApiaryObservation` (`observe.ts:948`) exposes; the agent cannot read the drought/heat hive state from the primary quality tool. **Fix:** add the four fields to the quality row.
- **Low (F34-07) [S]** — food-safety observation honey view (`observe.ts:543-557`) reads stale `moisturePct`/`floralPurityPct`, so it reports default 18 %/90 % instead of persisted `honey*` values. **Fix:** read persisted field names.

**Resolved (verified, no longer a finding):** regime/heat-dome observations are registered and reachable before loss.
