# Stage 1 — Orientation

An agent must see the drought coming, understand its water demand, and measure feed/water reserve cover before Night mortality settles. This stage checks what `buildObservation` and the read tools actually expose.

## What works

- **Drought events are published as alerts.** `buildObservation` filters active events (`src/farmbench/engine/observe.ts:881-884`) and emits one alert per event with `id: event:<id>`, `kind: 'event'`, `message: event.name` (e.g. "Drought"), `severity` and `expiresAtTick` (`observe.ts:885-892`). A text-only agent therefore sees that a drought is active and when it expires.
- **Event onset is dated and identified.** `dayEvents` projects `id`, `eventId`, `name`, `phase`, `severity` for events starting on the current day (`observe.ts:1023-1039`). This is how the agent learns the canonical `eventId` (`'drought'`) it must later pass to `claim_disaster_aid`.
- **Raw herd reserves are visible.** `buildObservation` maps each herd with `feedReserveKg`, `waterReserveL`, `healthPct`, `productUnits`, `avgWeightKg` and breeding/lactation fields (`observe.ts:708-740`). `get_herd_status` adds care-due reasons and neglect flags from `careStatus` (`observe.ts:813-857`).
- **A crisis alert exists once reserves are empty.** `herdCare` selection fires when `feedReserveKg <= 0` or `waterReserveL <= 0` (`observe.ts:813-822`), and `herdHealthAlerts` names `get_herd_status` as an enabling tool for critical health (`observe.ts:2046-2051`).
- **Aid has an advertised opportunity.** `PROFIT_OPPORTUNITIES` includes `risk_disaster_aid` with `tool: 'claim_disaster_aid'` and `requires: 'an active eligible disaster event'` (`src/farmbench/engine/profit-opportunities.ts:252-258`); `buildObservation` projects up to `MAX_OBSERVED_OPPORTUNITIES = 8` with `tool`/`label`/`requires` (`observe.ts:44-45,1120,1215-1216`). [[lat.md/tools#Observations]]

## What is broken or missing for an agent

- **No drought/water-demand readout.** The 1.5× drought water multiplier (`livestock-tick.ts:802`) is computed only inside the nightly tick and never written to state or observation. The agent sees `waterReserveL` but not the *elevated* demand, so it cannot know that its cover is shrinking ~33% faster than usual.
- **No early-warning cover view in the main observation.** `reserveQualityReport` (which computes `feedDaysRemaining` / `waterDaysRemaining`) exists in `src/farmbench/engine/livestock-reserves.ts:289-342` but is only reached by the depth tool, not by `buildObservation`. The only herd-care alert fires at `<= 0` (`observe.ts:818-819`) — i.e. after the shortage has already begun killing animals.
- **The cover-days tool is drought-blind.** `manage_livestock_depth action=reserves` calls `reserveQualityReport` with `dailyWaterL: animal?.daily_water_l_per_head` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:151-176`), the *base* rate. It does not apply the drought ×1.5, so during a declared drought it reports more water days of cover than will actually occur.
- **No pasture/forage view at all.** `FieldObservation` (`observe.ts:677-707`) exposes soil water/temp/trafficability, GDD, stage and intercrop companion but no `pastureAcres`, `forageKgHa` or withering signal. Even if the pasture code were live, the agent could not see it.
- **The aid opportunity can be crowded out.** `risk_disaster_aid` scores relevance 25 (`profit-opportunities.ts:510-514`) while `crop` (30), apiary (35), dairy/poultry (31), wool (27) and many other levers score higher; only the first eight opportunities are observed (`observe.ts:45,1215`). On a mixed herd farm the aid hint may never appear.
- **The aid opportunity is over-broad.** Its availability check is `state.events.length > 0` (`profit-opportunities.ts:394-395`), i.e. *any* event (even a breakdown or price spike), not an active eligible forage disaster.

## Fix

Add `droughtActive`, `waterLPerHeadEffective` (base ×1.5 under drought), `waterDaysRemainingEffective` and `forageKgHa`/`pastureAcres` to the herd/field observation, driven by the same `drought` flag used in `livestock-tick.ts:802`. Populate `buildObservation` alerts from `reserveQualityReport` with the drought-adjusted demand and an `enablingTool: 'manage_livestock'` (action `water`/`feed`) and `enablingTool: 'claim_disaster_aid'`. Narrow `risk_disaster_aid` availability to an active `FORAGE_DISASTER_EVENTS` event (`disaster-aid.ts:12-19`) and raise its relevance above the eight-item cut when a drought is active.

See [findings-and-fixes.md](findings-and-fixes.md) F-06, F-07.
