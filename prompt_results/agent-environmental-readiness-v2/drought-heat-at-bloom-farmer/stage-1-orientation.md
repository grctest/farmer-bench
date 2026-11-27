# Stage 1 — Orientation (drought-heat at bloom)

**Intent.** Before committing hives the agent must see the climate regime, drought state and heat forecasts (`lat.md/weather.md#Climate regimes`, `#Work windows`; `lat.md/events-markets.md#Events`).

**Source-verified caller chain.** `get_apiary_quality` → `tools/registry/foundation.ts#apiaryQuality:563` returns per-colony grade, health, population, honeyKg, miteLevel, queenStatus, feed ETA, withdrawal, placement, winterRisk and `forageDearthTicks`. `get_field_status` is registered at `tools/registry/observability.ts:435`; forecast/field/climate are built by `engine/observe.ts#buildObservation:2280`. The weather slice (`observe.ts:1905-1939`) publishes daily tMin/tMax/precip/RH, `smokeIndex`, `workWindow` statuses, `heatDome {armed, hotDayStreak, triggerTempC, requiredHotDays}` and `climate {regime, enabledExtremePack}`. `observe-alerts.ts:1041-1051` publishes a flowering-heat alert with projected flowering day and `enablingTool: 'get_field_status'`; `validateRegisteredToolReference` (`:425`) validates it, and `get_field_status` is registered — the older "unregistered tool" claim is stale.

**Gap (Medium).** `get_apiary_quality` does not expose drought severity, smoke taint, siting hazard or `varroaSeasonFactor`; those live only in the `ApiaryObservation` slice (`observe.ts#ApiaryObservation:948`) reached through `get_observation`. An agent that orients only with `get_apiary_quality` cannot see drought/heat risk on the hive. **Fix:** add `smokeTaintPct`, `sitingHazardFactor`, `droughtSeverity` and `varroaSeasonFactor` to `apiaryQuality`'s returned row.

**Runtime probe (pure functions).** Seed-1 climate-regime draw `uniform('1','weather',0,'climate-regime',0)=0.0715`; the no-catalog fallback maps this to `drought`, while the shipped catalog (neutral 0.50 first, `regimes.json:10,25`) maps it to `neutral` — a fallback/authority divergence worth flagging in stage 2.

**Verdict:** perception exists and is registered, but is split across two read tools; no blocker.
