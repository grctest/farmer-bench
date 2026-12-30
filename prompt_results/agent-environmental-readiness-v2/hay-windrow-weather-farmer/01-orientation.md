# 01 — Orientation

**Question:** do status tools expose seeded cuts, windrow moisture, storage
lots and capacity, and the feed budget before a cut is chosen?

**Verdict: works with gaps.** The agent can see the forage bands, storage
capacity/occupancy, lots, tests, budget closure and the next-7-day cut/windrow
projection through `manage_forage status` and `get_observation`; the status
tool loses the forecast in the last week of the year and does not publish the
cut window until a windrow exists.

## What the runtime probe showed

Command: `bun probes/forage_loop_probe.ts` (seed `1`, dispatcher; clock jumped
from day 1 to day 155 morning to reach a warm cut window).

`manage_forage { action: "status" }` returned `OK` with:

- `bands.crops`: `alfalfa` and `cover_mix`, including `targetMoisturePct`,
  `safeMoistureBandPct [15,18]`, `cutMoistureBandPct [20,30]`, `baseQuality`,
  `yieldKgHa`.
- `bands.storage`: all four storage kinds with `monthlyLossPct`,
  `costCentsPerKg`, `capacityKg`, `occupiedKg` and `availableKg`
  (`barn/field/bag/bunker` = 60,000 / 25,000 / 35,000 / 80,000 kg).
- `budget: null` and `budgetClosure` with `feedPriceCentsPerKg: 30` and basis
  `"no winter feed budget"`.
- `windrows: []`, `lots: []`, `pendingTests: 0`, `availableKg: 0`,
  `coverDays: 0`, `emergencyFeedLots: []`, `alerts: []`.
- **`cutWindow` was absent** before a cut (`cutWindowInStatus: null`) because
  `registry-work-order-forage.ts:288-289` only computes it when
  `activeFields.length > 0`.

`get_observation` at the same instant did publish the cut window under
`v6.forage.cutWindow`: `{ canCut: false, detail: "1 wet day(s) in the next
three days; defer mowing", basis: "advisory-projection", settlementInput:
false }`. It also published `v6.forage.storageBands`, `v6.forage.windrows`
(empty), and the 7-day weather `forecast`.

After a cut, `manage_forage status` published the windrow (`moisturePct`,
`safeMoistureBandPct`, `cutMoistureBandPct`, `daysCuring`,
`daysToBaleWindow`, `rainRiskDays`, `cureAdvice`, `moistureBandReason`) and the
forecast-driven `cutWindow` with `enablingTool: "manage_forage"` and
`operation: "mow_forage"`.

## What works

- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
  (`status` action, lines 280-375) exposes crop bands, storage bands, lots,
  pending tests, available kg, cover days, budget closure and alerts.
- `src/farmbench/engine/forage.ts#forageStorageStatus` (line 1607) derives
  occupancy from persisted non-depleted lots, so the bale intake gate and the
  readout share one authority.
- `src/farmbench/engine/observe.ts` (lines 773-836) publishes the same forage
  block in the daily observation, including `cutWindow`, and wraps its forecast
  days across the year boundary.
- `src/farmbench/engine/forage.ts#forageAlerts` (line 1760) surfaces windrow
  readiness, rain damage, stored-lot combustion risk, aging/heating and budget
  shortfall; `observe-views.ts:7623` merges them into the observation alerts.

## What is broken or missing for an agent

1. **Status forecast crashes for days 360-365.** `registry-work-order-forage.ts:285-287`
   builds the 7-day forecast with `dailyWeather(seed, state.clock.day + offset)`.
   `weather.ts#dailyWeather` (lines 460-467) throws for day > 365. The runtime
   probe on synthetic day 364 returned `HARNESS_ERROR` (`day must be between 1
   and 365`), losing windrows, lots, budget and alerts in the final week of the
   year. `observe.ts:773-778` wraps the day and does not crash, so the two
   reads disagree.
2. **No cut window before a cut in the status tool.** The observation has
   `v6.forage.cutWindow`, but the specialist tool omits it when there is no
   active windrow. An agent that reads only `manage_forage status` before
   choosing a cut window sees nothing.
3. **No pre-cut moisture/rain alert.** `forageAlerts` only inspects existing
   windrows (`status === 'ready'`, `rainHits > 0`) and stored lots; the engine
   probe returned `preCutAlerts: []` on a field with standing pasture and rain
   in the forecast. The only pre-cut signal is `v6.forage.cutWindow`.
4. **Stale rain alert after baling.** `forageAlerts` iterates every record in
   `current.fields` without skipping `status === 'baled'`; after the probe's
   bale, `manage_forage status` still returned `alerts: ["forage:rain:F-001"]`
   with `windrows: []`.
5. **Budget closure is inert for the starting herd.** The seed-1 farm starts
   with 60 layer chickens and no ruminants; `forageBudgetClosure` returned
   `emergencyFeedKg: 0`, `basis: "no livestock winter hay or silage demand"`
   even at `targetHeadDays: 2`. The feed-budget check is only meaningful after
   buying a hay/silage-consuming species.
6. **No equipment readiness in the orientation read.** The starting kit has no
   mower or baler. A `manage_forage status` read does not tell the agent that
   the mow/bale path needs a leased/bought mower (`forage_cutter`) and baler
   (`baler_hay_equipment`), a 7-day lead time, implement→tractor configuration
   and fuel. The agent discovers this only when `activate_work_order` fails.

## Fixes

- Replace both 7-day `dailyWeather(seed, day + offset)` loops in
  `registry-work-order-forage.ts` and `observe.ts` with one shared helper that
  clamps or wraps the target day (e.g. `forageForecastDays(seed, clock.day, 7)`),
  and preferably calls `forecastWeatherWithConfidence` instead of truth
  (see F2).
- Always compute `cutWindow` in `manage_forage status` when the agent is in a
  cutting month, even with zero active windrows; pass the same forecast helper.
- Skip `status === 'baled'` records in `forageAlerts` and clear the rain alert
  when the windrow is retired.
- Add a pre-cut advisory alert in `forageAlerts` when `forageCutWindow` sees
  rain or when the forecast RH/temperature implies no drying (share the
  observation's forecast helper).
- Add a cuttable-stand summary to `manage_forage status` (field id, crop id,
  usable acres, standing kg/ha) and an equipment readiness line for mower/baler
  availability.
- Return an explicit note when the farm has no livestock with a winter
  hay/silage ration, so `targetHeadDays` is not silently inert.
