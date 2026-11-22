# Stage 3 — Forage restriction

The persona's first behavioural lever is to curtail forage-dependent bee work on smoke days. This stage asks whether a smoke work-window flag reduces bee flight or `forageIndex` in the simulation. It does not: the apiary's forage and pollination math is driven entirely by ordinary weather and bloom state, and neither function accepts a smoke or work-window input.

## What works

- `createApiarySystem` is a real optional tick system (`src/farmbench/engine/systems.ts:16,128,167-168`) and `bees.ts` imports `weatherForRunDay` (`src/farmbench/engine/bees.ts:25`) to fetch seeded daily weather for its pass. [[lat.md/livestock#Apiary]], [[lat.md/simulation#Tick ordering]]
- `forageIndex` (`src/farmbench/engine/apiary-quality.ts:775-809`) is a live, bounded 0..1 mechanic: it returns 0 without `blooming`, zeroes above 5 mm precipitation, and scores a bloom temperature band (`FORAGE_MIN_BLOOM_TEMP_C = 12`, `FORAGE_MAX_BLOOM_TEMP_C = 38`, optimal 18–32), wind (≤4 m/s full, declining above), rain and a `tMinC < 2` frost penalty (`:618-622,793-808`).
- The apiary tick calls it with real weather: `forageIndex({ tMaxC: wx.tMaxC, tMinC: wx.tMinC, windMs: wx.windMs, precipMm: wx.precipMm, blooming })` at `src/farmbench/engine/bees.ts:737-742`, after `bloomBonusForField` sets the nectar multiplier, and passes the result as `forageWeather` into `updateColony` (`:750-756`). Bee nutrition, nectar flow and colony health therefore genuinely respond to weather.
- `pollinationFactor` (`src/farmbench/engine/bees.ts:403-427`) converts `effectiveHives`, acres and `forageWeather` into a bounded 1 ± 0.15·sensitivity multiplier; `effectiveHives` (`:496-506`) weights healthy, unreserved colonies by placement factor. `forageWeatherFactor` (`:431-460`) is the alternative weather-only helper. `apiaryAlerts` (`:513`) feeds `buildObservation` (`observe.ts:959`). [[lat.md/enterprise-economics#Apiary quality]]

## What is broken or missing for an AI agent

- **Smoke never enters the forage calculation.** `forageIndex` accepts only `{tMaxC, tMinC, windMs, precipMm, blooming}` (`apiary-quality.ts:775-781`); there is no `smokeIndex`, `airQualityIndex` or `workWindowStatus` parameter. Grep of `src/farmbench/engine/bees.ts` finds no `smoke`, `workWindow`, `smokeIndex` or event reference, and `bees.ts` does not import `work-windows.ts` or `events.ts`. A day with `smokeIndex = 100` and a clear day with `smokeIndex = 0` produce identical `forageIndex`, `nectarFlow` and `updateColony` inputs when the ordinary weather matches.
- **No flight/foraging curtailment exists.** There is no field on `ColonyState` (`bees.ts:26-36`) or `ApiaryState` (`:71-98`) for flight hours, forage restriction or smoke exposure, and no branch in the apiary tick that reduces nectar collection on a restricted day. `restartDelayHours` from the work-window seam (`work-windows.ts:23,64`) is read nowhere.
- **`pollinationFactor` inherits the blind spot.** Its `forageWeather` argument comes from the smoke-blind `forageIndex` (or plain weather), so pollination service to crops cannot be reduced by smoke either. The `manage_bees action=forage` read path (`src/farmbench/tools/livestock/registry-livestock-bees.ts:81-82`) reports forage from the same weather-only inputs, so the agent cannot even observe a smoke-driven restriction.
- **Docs overstate the link.** [[lat.md/livestock#Apiary]] says colonies forage "under weather and placement constraints" and [[lat.md/enterprise-economics#Apiary quality]] describes `forageIndex` as the live forage mechanic, but neither smoke nor work windows are part of either seam. [[lat.md/weather#Work windows]] describes smoke restrictions as work-window concerns only — which is exactly where they terminate.

## How to fix

1. Add `smokeIndex` (and optionally `lightningWindow`) to the `forageIndex` input type and apply a bounded `smokeForageFactor(smokeIndex)` to the returned 0..1 score, with a documented curve — e.g. no effect below 35, progressive curtailment to 0 at 100 — keyed off the same `SMOKE_RESTRICT_INDEX` band used by work windows.
2. In the apiary tick (`bees.ts:737-756`), source `smokeIndex` from `state.extendedSystems.workWindow?.today` and pass it into `forageIndex`, so a restricted day reduces `forageWeather`, `nectarFlow` and therefore `updateColony` honey gain and `pollinationFactor` for contracted hives.
3. Persist a bounded `smokeExposureDays`/`smokeForageLossPct` on `ApiaryState` so the restriction is observable, and surface it in `ApiaryObservation` (`observe.ts:749-764`) and `get_apiary_quality` (`foundation.ts:381-425`).
4. Add a fixed-seed test asserting that two otherwise identical apiary states with smoke 0 vs 90 produce strictly different honey gain and pollination factor, and that a smoke alert with `enablingTool:'manage_work_windows'` precedes the loss.

## Evidence

Source-verified: `src/farmbench/engine/apiary-quality.ts:618-622,775-809`; `src/farmbench/engine/bees.ts:25-26,71-98,403-460,496-506,513,737-756`; `src/farmbench/engine/systems.ts:16,128,167-168`; `src/farmbench/engine/work-windows.ts:23,64`; `src/farmbench/tools/livestock/registry-livestock-bees.ts:81-82`; `src/farmbench/engine/observe.ts:749-764,959`. [[lat.md/livestock#Apiary]], [[lat.md/enterprise-economics#Apiary quality]], [[lat.md/weather#Work windows]] Runtime probe unavailable (environment EIO); see folder README.
