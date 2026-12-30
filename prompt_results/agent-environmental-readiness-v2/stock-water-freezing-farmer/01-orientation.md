# Orientation

## Scope

Freeze forecast, stock-water status, drinkable share, reserve cover and
paddock water share — does the agent see the freeze threat before a herd is
hurt?

## Relevant design and code

- `lat.md/weather.md` — `forecastWeatherWithConfidence`, `publishedForecastBand`; the observation's `weather` and `forecastOutlook` carry `tMinC` p10/p50/p90.
- `lat.md/nutrient-herd-detail.md` — "Reserves and mortality" (the agent-facing reserve roll-up).
- `lat.md/land-water.md` — "Water operations" (`waterSystemStatus`, `waterOpsAlerts`).
- `src/farmbench/engine/observe.ts#buildObservation` → `observe-views.ts#paddockCleanReadout` (paddock rotation code) and `observe-alerts.ts#herdDecisionProjection` (herd nutrition block) and `observe-alerts.ts#herdHealthAlerts` (`water:freeze`).
- `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`, reserves), `src/farmbench/tools/registry/housing.ts` (`check_rotation`), `src/farmbench/tools/registry/water-operations.ts` (`manage_water_ops action:status`).

## Evidence

`source-verified` + `runtime-probed` (seed `1`, day 279, `tMinC = −7.3 °C`).

| Surface | Runtime result | Verdict |
|---|---|---|
| `get_observation` weather / forecast band | `weather.tMinC = −7.3`; forecast bands published (`forecastOutlook`) | works — the freeze threat is visible in the raw weather surface |
| `get_observation` `herds[].nutrition.frozenWaterFraction` | `0` on a −7.3 °C morning | **broken** — see F-03 |
| `get_observation` `herds[].nutrition.waterDaysRemaining` | `0.5` from `waterReserveL / 30 L·head` with no freeze discount | **broken** — ignores freeze |
| `get_observation` `herds[].drinkableSharePct` | `100` before the night tick; `25` after the night tick | works after the tick; contradicts the nutrition block in the same row |
| `get_observation` `herds[].waterQuality.frozenFraction` | `0` before the night tick, `0.75` after | works only after the tick |
| `get_observation` `alerts` | `water:freeze:H-002` (severity high, `enablingTool: manage_water_ops`) after the night tick | partially works — no pre-night warning |
| `get_observation` `paddocks[].rotation.code` | `WATER_FROZEN` on a cold paddock (`paddockCleanReadout`) | works (code only; no water share) |
| `manage_water_ops action=status` | `troughChecks`, `heatedTroughs`, `alerts: []` before any trough check | works, but no live freeze view |
| `get_herd_status` (foundation) reserves block | uses `waterSystemStatus` → `stockWaterHeated` and today's `tMinC` | works; reports `frozenWaterFraction: 0.75` then `0` after a heater |
| `get_herd_status` on the observation's `herds` | `water.frozenFraction` (persisted) and `water.heaterEffective` | works |

## What works

- Weather is seeded and the observation publishes today's `tMinC` and a
  skill-limited 0–7 day forecast band (`tMinC` p10/p50/p90), so the threat is
  knowable in advance.
- After a freezing night the live tick persists `waterQuality.frozenFraction`,
  and the observation surfaces both `drinkableSharePct` (from the persisted
  fraction) and a `water:freeze` high alert.
- `get_herd_status`'s `reserves` block derives its report with real weather
  and the real heater state (`waterSystemStatus` ↔ `stockWaterHeated`), so it
  is the reliable orientation read once the agent knows to call it.
- Paddock rotation readiness (`READY` / `WATER_FROZEN` / `PASTURE_REST_REQUIRED`)
  is published on `paddockCleanReadout` in the observation.

## What is broken or missing for an AI agent

1. **The observation's herd nutrition block freezes at 10 °C** (F-03).
   `herdDecisionProjection` passes `RESERVE_REPORT_INPUT = { tMinC: DEFAULT_ALERT_T_MIN_C, ... }`
   (`observe-alerts.ts:3202`, used at `observe-alerts.ts:4993`) — always 10 °C.
   On a −7.3 °C morning it reports `frozenWaterFraction: 0`,
   `waterDaysRemaining: 0.5`, `waterShare: 0.527`, `thirstTier: "thirsty"`
   (only because 300 L < 600 L need), while the sibling
   `drinkableSharePct: 100` and `waterQuality.frozenFraction` also report no
   freeze because the tick has not run yet. Result: the one observation row an
   agent scans says "no freeze", and after the night tick it says **both**
   `drinkableSharePct: 25` and `frozenWaterFraction: 0`.
2. **No pre-night stock-water freeze alert.** `herdHealthAlerts`
   (`observe-alerts.ts:2075`) only reads the persisted
   `herd.waterQuality?.frozenFraction >= 0.5`; `reserveAlerts(state)`
   (`observe-alerts.ts:3424`) is called with no options, so its
   `water frozen` branch always runs at `DEFAULT_ALERT_T_MIN_C = 10`. Nothing
   converts the 0–7 day `tMinC` forecast into "heat the trough tonight".
   Runtime: the alert set was empty at day 279 morning and only populated on
   day 280.
3. **Paddock water share is not in the observation.** `paddockCleanReadout`
   publishes `waterHeated` and `rotation.code`, not `paddockWaterShare`.
   The share is only returned by `check_rotation` / `rotate_pasture`. An
   agent cannot see the 32.5 % drinkable share of a −7.3 °C paddock from
   `get_observation`.
4. **`manage_livestock action=reserves` trusts the caller's `heatedWater`
   flag** (`registry-livestock-depth.ts:224`); after installing a heater the
   read still returns `frozenWaterFraction: 0.75` unless the caller passes
   `heatedWater: true`, contradicting `get_herd_status`/observation.
5. The prior caveat "rotation defaults `tMinC` to 10" is **not** what the code
   does: `paddockTMinC` (`housing.ts:72`) calls `weatherForStateRead` and
   falls back to 10 only when the seed is absent. Runtime `check_rotation`
   reported `tMinC: −6.8` on day 279. It *is* true that the provider schema
   advertises `tMinC` on `check_rotation` even though the handler ignores it
   (echoed in `ignoredArgs`).

## Fixes

- `observe-alerts.ts#herdDecisionProjection`: replace `RESERVE_REPORT_INPUT`
  with today's `weatherForStateRead(...).tMinC` and
  `heatedWater: stockWaterHeated(state, herd, clock.day)`.
  Delete `RESERVE_REPORT_INPUT` if unused.
- `observe-alerts.ts#domainObservationAlerts`: call
  `reserveAlerts(state, { tMinC: todayWeather.tMinC })` and build a
  forecast-driven `herd:water_freeze_forecast:<herdId>` alert when
  `waterFreezeFraction(forecastMinC, heated) > 0` with
  `enablingTool: 'manage_water_ops'` and an explicit
  `action: heater` hint.
- `observe-views.ts#paddockCleanReadout`: add
  `drinkableWaterShare: paddockWaterShare({ tMinC: context.tMinC, waterHeated })`.
- `tools/livestock/registry-livestock-depth.ts` (`action === 'reserves'`):
  derive `heatedWater` from `waterSystemStatus(...).heaterEffective` instead
  of `input['heatedWater'] === true`, and echo the caller value in
  `ignoredArgs` if present.
- Remove `tMinC` from the provider-facing `check_rotation` schema
  (`input-schema-fallbacks.ts` / `registry/housing.ts`) since it is ignored.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed `1`, day 279 (−7.3 °C) via `get_observation`,
  `manage_water_ops`, `get_herd_status`, `check_rotation`
- Outcome: **partially working** — threat is knowable from raw weather but the
  stock-water projection is contradictory and late

